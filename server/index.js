import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// 🔗 Supabase connect
console.log("URL:", process.env.SUPABASE_URL);
console.log("KEY:", process.env.SUPABASE_KEY);

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

//  POST API (form data save)
app.post("/register", async (req, res) => {
  try {
    const { name, email, phone, event } = req.body;

    const { data, error } = await supabase
  .from("registrations")
  .insert([
    {
      full_name: name,
      email: email,
      event_name: event
    }
  ])
  .select();

    if (error) {
      return res.status(400).json({ error });
    }

    res.json({ message: "Data saved", data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//  GET API (admin panel ke liye)
app.get("/registrations", async (req, res) => {
  const { data, error } = await supabase
    .from("registrations")
    .select("*");

  if (error) {
    return res.status(400).json({ error });
  }

  res.json(data);
});


app.listen(process.env.PORT, () => {
  console.log("Server running on port 5000");
});