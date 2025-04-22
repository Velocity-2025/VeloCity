import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import {
  collection,
  getDocs,
  doc,
  getFirestore,
  addDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../firebaseConfig";
import { Check, ChevronDown, ChevronUp } from "lucide-react-native";

export default function AdminNotifications() {
  const [sections, setSections] = useState({
    broadcast: true,
    targeted: false,
    users: false,
    logs: false,
  });

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const toggleSection = (key: keyof typeof sections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    fetchUsers();
    fetchLogs();
  }, []);

  const fetchUsers = async () => {
    const snap = await getDocs(collection(db, "users"));
    const list = snap.docs.map((d) => {
      const data = d.data();
      return { id: d.id, createdAt: data.createdAt, ...data };
    });
    setAllUsers(list);
  };

  const fetchLogs = async () => {
    const snap = await getDocs(collection(db, "notificationLogs"));
    const list = snap.docs.map((d) => {
      const data = d.data();
      return { id: d.id, createdAt: data.createdAt, ...data };
    });
    list.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });
    setLogs(list);
  };

  const sendNotification = async (userTokens: { id: string; token: string }[], type: "broadcast" | "targeted") => {
    if (!title || !body) {
      Alert.alert("Validation", "Please enter both title and body.");
      return;
    }

    setLoading(true);
    const sentTo: string[] = [];

    for (const user of userTokens) {
      const message = {
        to: user.token,
        sound: "default",
        title,
        body,
        data: { screen: "payment" },
      };

      try {
        await fetch("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Accept-Encoding": "gzip, deflate",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(message),
        });
        sentTo.push(user.id);
      } catch (err) {
        console.error("Error sending to", user.id, err);
      }
    }

    await addDoc(collection(db, "notificationLogs"), {
      type,
      title,
      body,
      createdAt: Timestamp.now(),
      recipients: sentTo,
    });

    Alert.alert("Success", `Sent to ${sentTo.length} users.`);
    setLoading(false);
    setTitle("");
    setBody("");
    fetchLogs();
  };

  const handleBroadcast = () => {
    const tokenList = allUsers
      .filter((u) => u.expoPushToken)
      .map((u) => ({ id: u.id, token: u.expoPushToken }));
    sendNotification(tokenList, "broadcast");
  };

  const handleTargeted = () => {
    const tokenList = allUsers
      .filter((u) => selectedUserIds.includes(u.id) && u.expoPushToken)
      .map((u) => ({ id: u.id, token: u.expoPushToken }));
    sendNotification(tokenList, "targeted");
  };

  const toggleUserSelect = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((uid) => uid !== id) : [...prev, id]
    );
  };

  const formatDate = (ts: any) => {
    if (!ts?.toDate) return "";
    return ts.toDate().toLocaleDateString() + " " + ts.toDate().toLocaleTimeString();
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>📢 Admin Notifications</Text>

      {/* Broadcast Section */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggleSection("broadcast")}>
          <Text style={styles.sectionTitle}>Send Broadcast Notification</Text>
          {sections.broadcast ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </TouchableOpacity>
        {sections.broadcast && (
          <View style={styles.sectionContent}>
            <TextInput placeholder="Title" value={title} onChangeText={setTitle} style={styles.input} />
            <TextInput
              placeholder="Body"
              value={body}
              onChangeText={setBody}
              style={styles.input}
              multiline
            />
            <TouchableOpacity style={styles.sendButton} onPress={handleBroadcast} disabled={loading}>
              <Text style={styles.sendText}>{loading ? "Sending..." : "Send to All"}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Targeted Section */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggleSection("targeted")}>
          <Text style={styles.sectionTitle}>Send to Specific Users</Text>
          {sections.targeted ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </TouchableOpacity>
        {sections.targeted && (
          <View style={styles.sectionContent}>
            <Text style={styles.subText}>Select users below:</Text>
            {allUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.userRow}
                onPress={() => toggleUserSelect(user.id)}
              >
                <Text style={styles.userText}>{user.name || "Unnamed"} ({user.currentPlan || "-"})</Text>
                {selectedUserIds.includes(user.id) && <Check color="#22c55e" />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.sendButton, { marginTop: 10 }]}
              onPress={handleTargeted}
              disabled={loading || selectedUserIds.length === 0}
            >
              <Text style={styles.sendText}>
                {loading ? "Sending..." : `Send to ${selectedUserIds.length} Users`}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* View All Users */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggleSection("users")}>
          <Text style={styles.sectionTitle}>View All Users</Text>
          {sections.users ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </TouchableOpacity>
        {sections.users && (
          <View style={styles.sectionContent}>
            {allUsers.map((u) => (
              <View key={u.id} style={styles.userRow}>
                <Text style={styles.userText}>
                  👤 {u.name || u.id.substring(0, 6)} — {u.currentPlan || "No plan"}
                </Text>
                <Text style={styles.subText}>Token: {u.expoPushToken ? "✅" : "❌"}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Logs Section */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.sectionHeader} onPress={() => toggleSection("logs")}>
          <Text style={styles.sectionTitle}>Notification Logs</Text>
          {sections.logs ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </TouchableOpacity>
        {sections.logs && (
          <View style={styles.sectionContent}>
            {logs.map((log) => (
              <View key={log.id} style={styles.logCard}>
                <Text style={styles.userText}>📨 {log.title}</Text>
                <Text style={styles.subText}>{log.body}</Text>
                <Text style={styles.subText}>👥 {log.recipients?.length} users • {formatDate(log.createdAt)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc", padding: 16 },
  header: { fontSize: 24, fontWeight: "bold", marginBottom: 20, color: "#1e293b" },
  section: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 16,
    borderColor: "#e2e8f0",
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#f1f5f9",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: "#1e293b" },
  sectionContent: { padding: 16 },
  input: {
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 12,
    fontSize: 16,
    color: "#1e293b",
  },
  sendButton: {
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  sendText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  userRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  userText: { fontSize: 14, color: "#1e293b" },
  subText: { fontSize: 12, color: "#64748b", marginTop: 4 },
  logCard: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    borderColor: "#e2e8f0",
    borderWidth: 1,
  },
});
