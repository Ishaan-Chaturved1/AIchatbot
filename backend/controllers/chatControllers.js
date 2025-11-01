import { Chat } from "../models/Chat.js";
import { Conversation } from "../models/Conversation.js";
import axios from "axios";

export const createChat = async (req, res) => {
  try {
    const userId = req.user._id;

    const chat = await Chat.create({
      user: userId,
    });

    res.json(chat);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const getAllChats = async (req, res) => {
  try {
    const chats = await Chat.find({ user: req.user._id }).sort({
      createdAt: -1,
    });

    res.json(chats);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const addConversation = async (req, res) => {
  try {
    const { question } = req.body;
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({
        message: "No chat with this id",
      });
    }

    // This model name comes directly from YOUR list of available models.
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro-latest:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const requestBody = {
      contents: [{ parts: [{ text: question }] }],
    };

    const config = {
      headers: {
        "Content-Type": "application/json",
      },
    };

    const geminiResponse = await axios.post(url, requestBody, config);

    const answer =
      geminiResponse.data.candidates[0]?.content?.parts[0]?.text ||
      "Sorry, I couldn't get a response.";

    const conversation = await Conversation.create({
      chat: chat._id,
      question,
      answer,
    });

    const updatedChat = await Chat.findByIdAndUpdate(
      req.params.id,
      { latestMessage: question },
      { new: true }
    );

    res.json({
      conversation,
      updatedChat,
    });
  } catch (error) {
    console.error(
      "Error in addConversation:",
      error.response ? error.response.data : error.message
    );
    res.status(500).json({
      message: "An error occurred while processing your request.",
    });
  }
};

export const getConversation = async (req, res) => {
  try {
    const conversation = await Conversation.find({ chat: req.params.id });

    if (!conversation)
      return res.status(404).json({
        message: "No conversation with this id",
      });

    res.json(conversation);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const deleteChat = async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);

    if (!chat)
      return res.status(404).json({
        message: "No chat with this id",
      });

    if (chat.user.toString() !== req.user._id.toString())
      return res.status(403).json({
        message: "Unauthorized",
      });

    // Also delete all associated conversations
    await Conversation.deleteMany({ chat: req.params.id });
    await chat.deleteOne();

    res.json({
      message: "Chat and associated conversations deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};