import { join } from "path";

import express from "express";
import session from "express-session";
import mongoose from "mongoose";

import { BlogPost } from "./models/blogpost.js";
import { AdminAccount } from "./models/admin_account.js";



const app = express();
const port = process.env.PORT || 3000;
const databaseUrl = process.env.DATABASE_URL

app.use(express.json());
app.use(express.static( join(import.meta.dirname, "/public") ));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60
    }
  })
);

app.use((request, response, next) => {
  response.locals.currentPath = request.path;
  response.locals.query = request.query;
  response.locals.username = request.session.username || null;
  next();
});

app.use((error, request, response, next) => {
  console.error(error.stack);
  response.status(500).send('Something broke!');
});

await mongoose
  .connect(databaseUrl)
  .catch(err => console.log(err));

  

app.set("view engine", "ejs");
app.set("views", join(import.meta.dirname, "/views"));


app.get("/", async (request, response) => {
  response.render("view_all_blogs", {
    posts: await BlogPost.find()
  });
});


app.get("/blogs", (request, response) => {
  response.redirect("/");
});

app.get("/blog", async (request, response) => {
  const { id } = request.query;

  if (!mongoose.isValidObjectId(id))
  {
    response
      .redirect("/");
    return;
  }

  const blogToShow = await BlogPost.findById(id);
  if (!blogToShow)
  {
    response
      .redirect("/");
    return;
  }

  response.render("view_one_blog", {
    title: blogToShow.title,
    author: blogToShow.author,
    date: blogToShow.date,
    content: blogToShow.content,
  });
});

app.get("/create-blog", (request, response) => {
  response.render("create_blog", {
    
  });
});


app.get("/log-in", (request, response) => {
  response.render("log_in_account", {
    error: null
  });
});

app.post("/log-in", async (request, response, next) => {
  const { username, password } = request.body;

  if (typeof(username) !== "string" || typeof(password) !== "string")
  {
    return response.status(401).render("log_in_account", {
      error: "Incorrect username or password."
    });
  }

  const adminToFind = {};
  adminToFind.username = username;

  const foundAdmin = await AdminAccount.findOne(adminToFind).select("+password");
  if (!foundAdmin || !(await foundAdmin.comparePassword(password)))
  {
    return response.status(401).render("log_in_account", {
      error: "Incorrect username or password."
    });
  }

  request.session.regenerate(function (err) {
    if (err)
      next(err);

    request.session.username = username;

    request.session.save(function (err) {
      if (err) return next(err);
      response.redirect("/");
    });
  });
});

app.post("/log-out", (request, response, next) => {
  request.session.user = null;
  request.session.save(function (err) {
    if (err) next(err);

    request.session.regenerate(function (err) {
      if (err) next(err);
      response.redirect("/");
    });
  });
})

app.get("/add-post", (request, response) => {
  if (!request.session.username)
  {
    response
      .status(403)
      .redirect("/");
    return;
  }

  response.render("create_blog", {
    error: null
  });
});

app.post("/add-post", async (request, response) => {
  if (!request.session.username)
  {
    response
      .status(403)
      .redirect("/");
    return;
  }

  const { title, author, content } = request.body;
  const postToAdd = new BlogPost();

  postToAdd.title = title;
  postToAdd.author = author;
  postToAdd.content = content;
  postToAdd.date = new Date();

  await postToAdd.save();
  response.redirect("/");
});

app.get("/edit-post", async (request, response) => {
  if (!request.session.username)
  {
    response
      .status(403)
      .redirect("/");
    return;
  }

  const { id } = request.query;

  if (!mongoose.isValidObjectId(id))
  {
    response
      .redirect("/");
    return;
  }

  const blogToEdit = await BlogPost.findById(id);
  if (!blogToEdit)
  {
    response
      .redirect("/");
    return;
  }

  response.render("edit_blog", {
    error: null,
    id: id,
    title: blogToEdit.title,
    author: blogToEdit.author,
    content: blogToEdit.content,
  });
});

app.post("/edit-post", async (request, response) => {
  if (!request.session.username)
  {
    response
      .status(403)
      .redirect("/");
    return;
  }

  const { id, title, author, content } = request.body;

  if (!mongoose.isValidObjectId(id))
  {
    response
      .redirect("/");
    return;
  }

  const blogToEdit = await BlogPost.findById(id);
  if (!blogToEdit)
  {
    response
      .redirect("/");
    return;
  }

  blogToEdit.title = title;
  blogToEdit.author = author;
  blogToEdit.content = content;

  await blogToEdit.save();
  response.redirect("/")
});

app.post("/delete-post", async (request, response) => {
  if (!request.session.username)
  {
    response
      .status(403)
      .redirect("/");
    return;
  }

  const { id } = request.body;

  if (!mongoose.isValidObjectId(id))
  {
    response
      .redirect("/");
    return;
  }

  const blogToShow = await BlogPost.findById(id);
  if (!blogToShow)
  {
    response
      .redirect("/");
    return;
  }

  await BlogPost.findByIdAndDelete(id);
  response.redirect("/");
});



app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
