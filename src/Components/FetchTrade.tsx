import { initializeApp } from "firebase/app";
import { getDatabase, ref as dataRef, get, child } from "firebase/database";

const firebaseConfig = {
    apiKey: "AIzaSyBB58xp4eCEEZQBpl4MxTFy6neYRi3u08E",
    authDomain: "trade-72ac8.firebaseapp.com",
    databaseURL: "https://trade-72ac8-default-rtdb.firebaseio.com",
    projectId: "trade-72ac8",
    storageBucket: "trade-72ac8.appspot.com",
    messagingSenderId: "551388964718",
    appId: "1:551388964718:web:34cc942c546d24c669837f",
    measurementId: "G-T79ZTREVMW"
  };

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

export const fetchTradeData = async () => {
    try {
        const dbRef = dataRef(database);
        const snapshot = await get(child(dbRef, `nativeTrades/`));
        if (snapshot.exists()) {
            return snapshot.val();
        } else {
            console.log("No data available");
            return [];
        }
    } catch (error) {
        console.error("Error fetching data:", error);
        return [];
    }
};
