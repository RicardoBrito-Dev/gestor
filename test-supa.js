const urlBase = "https://mdvcyilbntovgxusincs.supabase.co/rest/v1/";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1kdmN5aWxibnRvdmd4dXNpbmNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY0ODIwOTMsImV4cCI6MjEwMjA1ODA5M30.oZOnJfAc2vAh-bJYq_eWrL_3gkTNiggTBCeTF7M6dIw";

const tables = ["households", "household_members", "categories", "accounts", "transactions"];

async function checkTables() {
  for (const table of tables) {
    const res = await fetch(`${urlBase}${table}?select=*&limit=1`, {
      headers: { "apikey": key, "Authorization": `Bearer ${key}` }
    });
    console.log(`${table}: ${res.status}`);
  }
}
checkTables();
