const { Schema, model } = require("mongoose");

const chatMessageSchema = new Schema(
  {
    sender: { type: String, required: true, trim: true },
    avatar: { type: String, default: "" },
    text: { type: String, required: true, trim: true },
    channel: { type: String, default: "general", index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    userEmail: { type: String, lowercase: true, trim: true, default: "" },
  },
  { timestamps: true }
);

chatMessageSchema.index({ channel: 1, createdAt: -1 });

module.exports = model("ChatMessage", chatMessageSchema);
