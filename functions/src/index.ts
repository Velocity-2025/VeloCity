import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";


admin.initializeApp();
const db = admin.firestore();

interface UserData {
  expoPushToken?: string;
  subscriptionEnds?: FirebaseFirestore.Timestamp | Date;
  currentPlan?: string;
}


export const sendSubscriptionAlerts = functions.pubsub
  .schedule("every 24 hours")
  .timeZone("Asia/Colombo")
  .onRun(async () => {
    const now = new Date();
    const usersSnapshot = await db.collection("users").get();
    for (const doc of usersSnapshot.docs) {
      const user = doc.data() as UserData;
      const token = user.expoPushToken;

      if (!token || !user.subscriptionEnds || !user.currentPlan) continue;

      const expiry =
        user.subscriptionEnds instanceof admin.firestore.Timestamp ?
          user.subscriptionEnds.toDate() :
          new Date(user.subscriptionEnds);

      const msDiff = expiry.getTime() - now.getTime();
      const daysLeft = Math.ceil(msDiff / (1000 * 60 * 60 * 24));

      if (daysLeft === 2) {
        await sendPushNotification(token, {
          title: "Your plan expires soon",
          body: `Your ${user.currentPlan} plan ends in 2 days. Renew now!`,
        });
      } else if (daysLeft === 0) {
        await sendPushNotification(token, {
          title: "Your plan has expired",
          body: "Renew your subscription to keep riding!",
        });
      }
    }

    console.log("✅ Notifications sent successfully.");
    return null;
  });

/**
 * Sends a push notification via Expo.
 *
 * @param {string} to - The Expo push token of the recipient
 * @param {{ title: string, body: string }} payload - Notification titleandbody
 */
async function sendPushNotification(to:string,
  payload:{title:string;body:string}) {
  const fetch = (await import("node-fetch")).default;
  const message = {
    to,
    sound: "default",
    title: payload.title,
    body: payload.body,
    data: {screen: "payment"},
  };

  await fetch(
    "https://exp.host/--/api/v2/push/send",
    {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    }
  );
}
