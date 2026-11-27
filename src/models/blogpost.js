import mongoose from "mongoose";

const blogpostSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  author: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  date: {
    type: Date,
    required: true,
  }
});

const blogpostModel = mongoose.model("blogpost", blogpostSchema);

export const BlogPost = blogpostModel