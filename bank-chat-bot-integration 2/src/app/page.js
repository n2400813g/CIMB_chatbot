"use client";

import {
  Stack,
  Box,
  Flex,
  Text,
  Image,
  Input,
  IconButton,
  chakra,
} from "@chakra-ui/react";
import { FiArrowUp } from "react-icons/fi";
import { useChat } from "ai/react";
import { createClient } from "~/supabase/client";
import { useEffect } from "react";

const supabase = createClient();

const Message = ({ message }) => {
  if (message.role == "user") {
    // USER
    return (
      <Stack
        direction={"row"}
        gap={"8px"}
        width={"100%"}
        justifyContent={"flex-end"}
      >
        <Flex
          flexDir={"col"}
          justifyContent={"center"}
          alignItems={"center"}
          className="bg-neutral-200"
          minHeight={"50px"}
          borderRadius={"12px"}
          padding={"12px"}
          width={"65%"}
        >
          <Text fontSize={"lg"}>{message.content}</Text>
        </Flex>
        <Image
          src="/user_logo.png"
          alt="CIMB"
          width={"48px"}
          height={"48px"}
          borderRadius={"24px"}
        />
      </Stack>
    );
  } else {
    // CHATBOT
    return (
      <Stack direction={"row"} gap={"12px"} width={"100%"}>
        <Image
          src="/cimb_logo.png"
          alt="CIMB"
          width={"48px"}
          height={"48px"}
          borderRadius={"24px"}
        />
        <Flex
          flexDir={"col"}
          justifyContent={"center"}
          alignItems={"center"}
          className="bg-red-300"
          minHeight={"50px"}
          borderRadius={"12px"}
          padding={"12px"}
          width={"65%"}
        >
          <Text fontSize={"lg"}>{message.content}</Text>
        </Flex>
      </Stack>
    );
  }
};

export default function Home() {
  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    error,
    data,
    isLoading,
  } = useChat({
    api: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/chat`,
    initialMessages: [
      {
        content:
          "Hi there, I'm the CIMB Assistant! Ask me anything about CIMB and I'll try my best to answer you.",
        role: "assistant",
      },
    ],
  });

  useEffect(() => {
    console.log("MESSAGES:");
    console.log(messages);
    console.log("ERROR:");
    console.log(error);
    console.log("DATA:");
    console.log(data);
  }, [messages, error, data]);

  return (
    <div className="bg-zinc-400">
      {/* Top Nav Bar */}
      <Flex
        flexDirection={"column"}
        justifyContent={"center"}
        alignItems={"center"}
        paddingY={"12px"}
        marginBottom={"12px"}
        position={"fixed"}
        top={"0"}
        width={"100%"}
        zIndex={"1"}
        bgColor={"white"}
        className="shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),_0_2px_4px_-1px_rgba(0,0,0,0.06)]"
      >
        <Text fontSize={"2xl"} fontWeight={"bolder"}>
          Ask CIMB Assistant
        </Text>
      </Flex>
      {/* Chat History */}
      <Stack
        direction={"column"}
        gap={"32px"}
        justifyContent={"flex-start"}
        alignItems={"center"}
        paddingTop={"84px"}
        paddingX={"12px"}
        zIndex={"0"}
        minHeight={"100vh"}
        paddingBottom={"200px"}
      >
        {messages &&
          messages.map((message, index) => {
            return <Message key={index} message={message} />;
          })}
      </Stack>
      {/* Text Input + Send */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();

          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (!session) {
            return;
          }

          handleSubmit(e, {
            options: {
              headers: {
                authorization: `Bearer ${session.access_token}`,
              },
              body: {
                input,
              },
            },
          });
        }}
      >
        <Stack
          direction={"row"}
          gap={"6px"}
          justifyContent={"center"}
          alignItems={"center"}
          position={"fixed"}
          bottom={"0"}
          left={"2.5%"}
          width={"95%"}
          zIndex={"1"}
          paddingTop={"20px"}
          paddingBottom={"40px"}
          paddingX={"24px"}
          bgColor={"white"}
          className="shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1),_0_-2px_4px_-1px_rgba(0,0,0,0.06)] rounded-t-lg"
        >
          <input
            type="text"
            placeholder="Reply to CIMB Assistant..."
            className={`
            w-full 
            px-3 
            py-2 
            bg-transparent
            text-gray-900 
            placeholder:text-gray-500
            text-base
            outline-none
            `}
            value={input}
            onChange={handleInputChange}
          />
          <IconButton
            size={"lg"}
            variant={"solid"}
            bg={"red"}
            color={"white"}
            borderRadius={"12px"}
            type={"submit"}
          >
            <FiArrowUp />
          </IconButton>
        </Stack>
      </form>
    </div>
  );
}
