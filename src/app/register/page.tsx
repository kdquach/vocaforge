"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const [message, setMessage] = useState("");

  const handleRegister = async () => {
    setMessage("Creating account...");

    const { data, error } = await authClient.signUp.email({
      name: "Test User",
      email: "test@vocaforge.com",
      password: "12345678",
    });

    if (error) {
      setMessage(`Error: ${error.message}`);
      return;
    }

    console.log(data);
    setMessage("Register successful!");
  };

  return (
    <main className="p-10">
      <h1 className="text-2xl font-bold">VocaForge Register Test</h1>

      <button
        onClick={handleRegister}
        className="mt-6 rounded bg-black px-4 py-2 text-white"
      >
        Create Test Account
      </button>

      <p className="mt-4">{message}</p>
    </main>
  );
}
