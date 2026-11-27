import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const adminAccountSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    select: false
  },
});

adminAccountSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

export async function encryptPassword(passwordToEncrypt)
{
  return bcrypt.hash(passwordToEncrypt, 12);
}

const adminAccountModel = mongoose.model("account", adminAccountSchema);

export const AdminAccount = adminAccountModel