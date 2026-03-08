const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const bodyParser = require("body-parser");
const { v4: uuidv4 } = require("uuid");

const app = express();

app.use(cors());
app.use(bodyParser.json());

const db = new sqlite3.Database("database.db", (err) => {
  if (err) {
    console.error("Erreur ouverture DB:", err.message);
  } else {
    console.log("SQLite connected");
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT,
      prenom TEXT,
      nom TEXT,
      tel TEXT,
      cin TEXT,
      terrain TEXT,
      ville TEXT,
      date TEXT,
      horaire TEXT
    )
  `, (err) => {
    if (err) {
      console.error("Erreur création table:", err.message);
    } else {
      console.log("Table reservations prête");
    }
  });
});


app.post("/api/reserver", (req, res) => {
  const { prenom, nom, tel, cin, terrain, ville, date, horaire } = req.body;

  if (!prenom || !nom || !tel || !cin || !terrain || !ville || !date || !horaire) {
    return res.status(400).json({ error: "missing data" });
  }

  db.get(
    `SELECT id FROM reservations WHERE terrain = ? AND date = ? AND horaire = ?`,
    [terrain, date, horaire],
    (checkErr, existing) => {
      if (checkErr) {
        console.error("Erreur CHECK:", checkErr.message);
        return res.status(500).json({ error: "db error", details: checkErr.message });
      }

      if (existing) {
        return res.status(409).json({ error: "Ce créneau est déjà réservé." });
      }

      const code = uuidv4().slice(0, 8);

      db.run(
        `INSERT INTO reservations (code, prenom, nom, tel, cin, terrain, ville, date, horaire)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [code, prenom, nom, tel, cin, terrain, ville, date, horaire],
        function (err) {
          if (err) {
            console.error("Erreur INSERT:", err.message);
            return res.status(500).json({ error: "db error", details: err.message });
          }

          res.json({
            success: true,
            code
          });
        }
      );
    }
  );
});

app.get("/api/reservations", (req, res) => {
  db.all(`SELECT * FROM reservations ORDER BY id DESC`, [], (err, rows) => {
    if (err) {
      console.error("Erreur SELECT:", err.message);
      return res.status(500).json({ error: "db error", details: err.message });
    }

    res.json(rows);
  });
});

app.get("/api/planning", (req, res) => {
  const { terrain, date } = req.query;

  if (!terrain || !date) {
    return res.status(400).json({ error: "terrain and date required" });
  }

  db.all(
    `SELECT horaire FROM reservations WHERE terrain = ? AND date = ?`,
    [terrain, date],
    (err, rows) => {
      if (err) {
        console.error("Erreur planning:", err.message);
        return res.status(500).json({ error: "db error", details: err.message });
      }

      res.json(rows);
    }
  );
});

app.delete("/api/delete/:id",(req,res)=>{

const id = req.params.id;

db.run(
"DELETE FROM reservations WHERE id=?",
[id],
function(err){

if(err){
return res.status(500).json({error:"db error"});
}

res.json({success:true});

});

});

app.post("/api/admin-login", (req, res) => {
  const { username, password } = req.body;

  const ADMIN_USER = "admin";
  const ADMIN_PASS = "123456";

  if (username === ADMIN_USER && password === ADMIN_PASS) {
    return res.json({
      success: true,
      token: "admin-ok"
    });
  }

  return res.status(401).json({
    success: false,
    error: "Identifiants invalides"
  });
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});