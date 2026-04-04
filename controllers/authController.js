// bring your models IN
import User from "../models/user.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";

// database in another continent so use async + use try catch
export const register = async (request, reply) => {
  try {
    // validate the body
    const { name, email, password, country } = request.body;

    // validate the fields
    if (!name || !email || !password) {
      return reply
        .send({ message: "Please provide all required user credentials" })
        .send({ status: 404 });
    }

    // hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // create a new user
    const user = new User({ name, email, password: hashedPassword, country });
    await user.save();

    // return a response
    return reply.code(201).send({
      message: "user registered successfully.",
      data: user,
    });
  } catch (err) {
    return reply.send(err);
  }
};

export const login = async (request, reply) => {
  try {
    // validate the body
    const { email, password } = request.body;

    // validate the fields
    if (!email || !password) {
      reply
        .send({
          message: "Please provide all required user credentials to login.",
        })
        .send({ status: 404 });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return reply.code(400).send({ message: "Invalid email or password" });
    }

    // validate the password
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return reply.code(400).send({ message: "Invalid email or password" });
    }

    // access jwt token and then send it to the reply (SO frontend people can access it)
    const token = request.server.jwt.sign({ id: user._id }); // the payload i guess here is the user._id
    // make sure to register the fastify jwt plugin in server.js for this code to work
    reply.send({ token });
  } catch (error) {
    reply.send(err);
  }
};

export const forgotPassword = async (request, reply) => {
  try {
    const { email } = request.body;
    const user = await User.findOne({ email });
    if (!user) {
      return reply.notFound("User not found."); // notFound is available due to sensible plugin!
    }

    // these are NOT jwt token, it is the resetPasswordToken (like a refresh token)?
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

    // save token to the DB
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpiry = resetPasswordExpire;

    await user.save({ validateBeforeSave: false });

    // request.server is like the fastify object
    const resetUrl = `https://localhost:${request.server.config.PORT}/api/auth/reset-password/${resetToken}`;

    reply.send({ resetUrl });
  } catch (error) {
    reply.send(error);
  }
};

export const resetPassword = async (request, reply) => {
  console.log(request.params);

  const resetToken = request.params.token; // we will call our params field 'token' in the frontend
  const { newPassword } = request.body;

  // find user based on reset token
  const user = await User.findOne({
    resetPasswordToken: resetToken,
    resetPasswordExpiry: { $gt: Date.now() },
  });

  if (!user) {
    return reply.badRequest("Invalid or expired password reset token.");
  }

  //hash the password
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // store into db, flush out token and expiry
  user.password - hashedPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpiry = undefined;

  await user.save();

  return reply.code(200).send({ message: "password reset successfully." });
};

// jwt token are stateless -> Stateless = no DB lookup needed just to validate the token. the server will sign the token and compare signature etc.

export const logout = async (request, reply) => {
  // JWT are stateless, use strategy like refresh token for more (since access tokens which are jwts are short-lived)
  reply.send({ message: "User logged out" });
};
