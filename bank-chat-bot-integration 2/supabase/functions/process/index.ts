import { createClient } from "@supabase/supabase-js";
import { processMarkdown } from "../_lib/markdown-parser.ts";

// These are automatically injected
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

Deno.serve(async (req) => {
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
        authorization,
      },
    },
    auth: {
      persistSession: false,
    },
  });

  const { document_id } = await req.json();

  const { data: document } = await supabase
    .from("documents_with_storage_path")
    .select()
    .eq("id", document_id)
    .single();

  if (!document?.storage_object_path) {
    return new Response(
      JSON.stringify({ error: "Failed to find uploaded document" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  console.log("document.storage_object_path")
  console.log(document.storage_object_path)

  const { data: list, error: list_error } = await supabase
  .storage
  .from('files')
  .list()

  // const { data: list, error: list_error } = await supabase
  // .storage
  // .from('files')
  // .list('folder', {
  //   limit: 100,
  //   offset: 0,
  //   sortBy: { column: 'name', order: 'asc' },
  // })


  if (list_error) {
    console.log(list_error);
    return new Response(
      JSON.stringify({ error: "Failed to list storage objects" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  } else {
    console.log("list")
    console.log(list)
  }


  // Use the Supabase client to download the file by storage path.
  const { data: file, error: file_error } = await supabase.storage
    .from("files")
    .download(document.storage_object_path);

  if (!file) {
    console.log(file_error);
    return new Response(
      JSON.stringify({ error: "Failed to download storage object" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const fileContents = await file.text();

  // Process the md file
  const processedMd = processMarkdown(fileContents);

  const { error } = await supabase.from("document_sections").insert(
    processedMd.sections.map(({ content }) => ({
      document_id,
      content,
    })),
  );

  if (error) {
    console.error(error);
    return new Response(
      JSON.stringify({ error: "Failed to save document sections" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  console.log(
    `Saved ${processedMd.sections.length} sections for file '${document.name}'`,
  );

  return new Response(null, {
    status: 204,
    headers: { 'Content-Type': 'application/json' },
  });
});
