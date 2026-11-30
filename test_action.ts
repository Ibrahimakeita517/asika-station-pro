import { getStationDetailsForPdg } from "./app/actions/pdg";

async function test() {
  const id = "b3137a92-2af0-4b18-bb58-c372fff0160b";
  try {
    const data = await getStationDetailsForPdg(id);
    console.log("Data found:", !!data);
    if (data) {
      console.log("Station Name:", data.station.name);
    } else {
      console.log("No station found for ID:", id);
    }
  } catch (e) {
    console.error("Action error:", e);
  }
}

test().catch(console.error);
