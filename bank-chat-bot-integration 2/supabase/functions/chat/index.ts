import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.21.0";
import { codeBlock } from "https://esm.sh/common-tags@1.8.2";
import OpenAI from "https://deno.land/x/openai@v4.58.2/mod.ts";
import { CoreMessage, streamText } from "https://esm.sh/ai@3.4.33";

import { openai } from "https://esm.sh/@ai-sdk/openai";

import { EmbeddingCreateParams } from "https://deno.land/x/openai@v4.58.2/resources/mod.ts";

const openai_obj = new OpenAI({
  apiKey: Deno.env.get("OPENAI_API_KEY"),
});

// These are automatically injected
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (!supabaseUrl || !supabaseAnonKey) {
    return new Response(
      JSON.stringify({
        error: "Missing environment variables.",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const authorization = req.headers.get("Authorization");

  // console.log("authorization");

  if (!authorization) {
    return new Response(
      JSON.stringify({ error: `No authorization header passed` }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: authorization,
      },
    },
    auth: {
      persistSession: false,
    },
  });

  // Receive chat frfom frontend

  const { chatId, message, messages } = await req.json();

  console.log(messages);

  const FilterLLM_CompletionMessages:
    OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: codeBlock`
            You're an AI assistant that helps to determine the type of user query.

            Types of query:
            1. Bank Q&A (1): Questions related to banking services, policies, features, or transactions. Example: "Why is CIMB enhancing the E-Alert notification service?"
            2. Product Recommendation (2): Queries requesting recommendations for for financial products.

            Always return a JSON array of objects.

            {
              "question_type": 1 | 2
            }
        `,
      },
      ...messages,
    ];
  // const completionMessages:
  // OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
  //   {
  //     role: "system",
  //     content: codeBlock`
  //           You're an AI assistant that helps to determine the type of user query.

  //           Types of query:
  //           1. Bank Q&A (1): Questions related to banking services, policies, features, or transactions. Example: "Why is CIMB enhancing the E-Alert notification service?"
  //           2. Product Recommendation (2): Queries requesting recommendations for for financial products.
  //           3. Neither (3): If a query doesn't fit either category. Example: "Where can I find good food"

  //           Always return a JSON array of objects or an empty JSON array, nothing else.

  //           {
  //             "type of question": 1 | 2 | 3
  //             "response": "..." #If question is type 3, write a message to the user to request only for bank related query or product recommendation. If question is type 1 or 2, return an empty string.
  //           }
  //       `,
  //   },
  //   ...messages
  // ];

  const response = await openai_obj.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: FilterLLM_CompletionMessages,
    max_tokens: 1024,
    temperature: 0,
    response_format: { "type": "json_object" },
  });

  if (response.choices[0].message == null) {
    return new Response(
      JSON.stringify({ error: "Error in filtering LLM" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  const filter_llm_response = JSON.parse(
    response.choices[0].message.content!,
  );

  let completionMessages: Array<CoreMessage> = [];

  if (filter_llm_response.question_type == 1) {
    console.log("Entering type === 1");
    const latest_message = messages[messages.length - 1];

    const params: EmbeddingCreateParams = {
      input: latest_message.content,
      model: "text-embedding-ada-002",
    };

    const output = await (openai_obj.embeddings.create(params));

    const embedding = JSON.stringify(output.data[0].embedding);

    const { data: documents, error: matchError } = await supabase
      .rpc("match_document_sections", {
        embedding,
        match_threshold: 0.8,
      })
      .select("content")
      .limit(5);

    if (matchError) {
      console.error(matchError);

      return new Response(
        JSON.stringify({
          error: "There was an error matching hawker, please try again.",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const injectedDocs = documents && documents.length > 0
      ? documents.map(({ content }) => content).join("\n\n")
      : "No documents found";

    completionMessages = [
      {
        role: "user",
        content: codeBlock`
          You're an AI assistant who answers questions about documents.

          You're a chat bot, so keep your replies succinct.

          You're only allowed to use the documents below to answer the question.

          If the question isn't related to these documents, say:
          "Sorry, I couldn't find any information on that."

          If the information isn't available in the below documents, say:
          "Sorry, I couldn't find any information on that."

          Do not go off topic.

          Documents:
          ${injectedDocs}
        `,
      },
      ...messages,
    ];
  } else {
    // Product recommendation

    const { data: { user }, error: loginError } = await supabase.auth.getUser();

    if (!user) {
      return new Response(
        JSON.stringify({ error: `No user found` }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    // Select user data from the `user database
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (!userData) {
      return new Response(
        JSON.stringify({ error: `No user data found` }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    } else {
      delete userData.id;
      delete userData.user_id;
    }

    // Select all product data from the `products` database
    const { data: productsData, error: productsError } = await supabase
      .from("products")
      .select("*");

    if (!productsData) {
      return new Response(
        JSON.stringify({ error: `No products data found` }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const formattedUserData = userData
      ? Object.entries(userData)
        .map(([key, value]) => `${key}: ${value}`)
        .join("\n")
      : "No user data found";

    const formattedProductsData = productsData && productsData.length > 0
      ? productsData
        .map(
          ({ type, name, information }) =>
            `Type: ${type}\nName: ${name}\nOther Information: ${information}`,
        )
        .join("\n\n") // Separate each product entry with a double newline for readability
      : "No products found";

    completionMessages = [
      {
        role: "user",
        content: codeBlock`
      You're an AI assistant who recommends user's product based on user data.

      You're only allowed to use the products below to answer the question.

      If the question isn't related to these documents, say:
      "Sorry, I can't give you recommendation"

      Do not go off topic.

      User:
      ${formattedUserData}

      Products:
      ${formattedProductsData}
    `,
      },
      ...messages,
    ];
  }

  const result = await streamText({
    model: openai("gpt-3.5-turbo"),
    messages: completionMessages,
  });

  return result.toDataStreamResponse({ headers: corsHeaders });
});
