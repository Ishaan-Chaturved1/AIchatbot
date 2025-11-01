import axios from "axios";
import { createContext, useContext, useEffect, useState } from "react";
import { server } from "../main";
import toast from "react-hot-toast";

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [prompt, setPrompt] = useState("");
  const [newRequestLoading, setNewRequestLoading] = useState(false);

  async function fetchResponse() {
    if (prompt === "") return alert("Write prompt");

    // Optimistic UI update: show user's question immediately
    const userMessage = { question: prompt, answer: "..." };
    setMessages((prev) => [...prev, userMessage]);

    setNewRequestLoading(true);
    const currentPrompt = prompt;
    setPrompt("");

    try {
      // Send ONLY the prompt to YOUR backend
      const { data } = await axios.post(
        `${server}/api/chat/${selected}`,
        {
          question: currentPrompt,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      // Replace the temporary message with the real one from the backend
      setMessages((prev) =>
        prev.map((msg) =>
          msg.question === currentPrompt ? data.conversation : msg
        )
      );
    } catch (error) {
      toast.error("Something went wrong");
      console.log(error);
      // Remove the temporary message on error
      setMessages((prev) => prev.filter((msg) => msg.question !== currentPrompt));
    } finally {
      setNewRequestLoading(false);
    }
  }

  const [chats, setChats] = useState([]);
  const [selected, setSelected] = useState(null);

  async function fetchChats() {
    try {
      const { data } = await axios.get(`${server}/api/chat/all`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setChats(data);
      if (data.length > 0) {
        setSelected(data[0]._id);
      }
    } catch (error) {
      console.log(error);
    }
  }

  const [createLod, setCreateLod] = useState(false);

  async function createChat() {
    setCreateLod(true);
    try {
      await axios.post(
        `${server}/api/chat/new`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      fetchChats();
    } catch (error) {
      toast.error("Something went wrong");
    } finally {
      setCreateLod(false);
    }
  }

  const [loading, setLoading] = useState(false);

  async function fetchMessages() {
    if (!selected) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`${server}/api/chat/${selected}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      setMessages(data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function deleteChat(id) {
    try {
      const { data } = await axios.delete(`${server}/api/chat/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      toast.success(data.message);
      fetchChats();
    } catch (error) { // Added the missing opening brace here
      console.log(error);
      toast.error("Something went wrong");
    }
  }

  useEffect(() => {
    if (localStorage.getItem("token")) {
      fetchChats();
    }
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [selected]);

  return (
    <ChatContext.Provider
      value={{
        fetchResponse,
        messages,
        prompt,
        setPrompt,
        newRequestLoading,
        chats,
        createChat,
        createLod,
        selected,
        setSelected,
        loading,
        setLoading,
        deleteChat,
        fetchChats,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const ChatData = () => useContext(ChatContext);

