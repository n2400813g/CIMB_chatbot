"use client";

import "./globals.css";

import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
      </body>
    </html>
  );
}
