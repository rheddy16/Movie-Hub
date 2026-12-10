// Import Firestore configuration (folder name is "configurations")
const { db } = require("./configurations/firebaseConfig");

// Test Firestore connection
async function testConnection() {
  try {
    const collections = await db.listCollections();
    console.log("Successfully connected to Firestore!");
    console.log("Collections found:");
    collections.forEach((collection) => {
      console.log(`- ${collection.id}`);
    });

    const movies = await db.collection("movies").get();
    console.log(`Movies in Firestore: ${movies.size}`);
  } catch (error) {
    console.error("Firestore connection failed:");
    console.error(error);
    process.exitCode = 1;
  }
}

testConnection();
