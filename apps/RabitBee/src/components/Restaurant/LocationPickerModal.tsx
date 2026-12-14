import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Feather from "react-native-vector-icons/Feather";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../../supabaseClient";
import { useDeliveryLocationStore, DeliveryLocationTag } from "../../stores/useDeliveryLocationStore";

const { height } = Dimensions.get("window");

const TAG_OPTIONS = [
  { key: "home" as const, label: "Home", icon: "home", color: "#4F7CFF" },
  { key: "work" as const, label: "Work", icon: "briefcase", color: "#22C55E" },
  { key: "other" as const, label: "Other", icon: "map-pin", color: "#FF7A00" },
];

type ViewMode = "list" | "edit";

interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect?: (data: any) => void;
}

export default function LocationPickerModal({ visible, onClose, onSelect }: LocationPickerModalProps) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Single modal — two views
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [editTarget, setEditTarget] = useState<any | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editTag, setEditTag] = useState<"home" | "work" | "other">("home");
  const [saving, setSaving] = useState(false);

  const setLocation = useDeliveryLocationStore(s => s.setLocation);
  const { location: currentLocation } = useDeliveryLocationStore();

  useEffect(() => {
    if (visible) {
      setViewMode("list");
      setEditTarget(null);
      loadSavedAddresses();
    }
  }, [visible]);

  const loadSavedAddresses = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from("user_addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!error && data) setAddresses(data);
    } catch (e) {
      console.log("Error loading addresses", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (addr: any) => {
    setLocation({
      latitude: addr.latitude || 0,
      longitude: addr.longitude || 0,
      fullAddress: addr.address,
      primaryLabel: addr.tag ? addr.tag.toUpperCase() : "SAVED",
      secondaryLabel: addr.address,
      tag: (addr.tag ? addr.tag.charAt(0).toUpperCase() + addr.tag.slice(1) : "Home") as DeliveryLocationTag,
      deliverability: "deliverable",
      instructions: undefined,
      nearbyLandmark: undefined,
    });
    if (onSelect) onSelect({ latitude: addr.latitude, longitude: addr.longitude, address: addr.address });
    onClose();
  };

  const handleAddNew = () => {
    onClose();
    setTimeout(() => navigation.navigate("HomeTab", { screen: "PremiumLocationSelect" }), 150);
  };

  const handleDelete = (addrId: string, addrText: string) => {
    Alert.alert(
      "Delete Address",
      `Remove "${addrText.slice(0, 50)}${addrText.length > 50 ? "..." : ""}" from your saved addresses?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setAddresses(prev => prev.filter((a: any) => a.id !== addrId));
            const deletedAddr = addresses.find((a: any) => a.id === addrId);
            if (deletedAddr && currentLocation?.fullAddress === deletedAddr.address) {
              setLocation({
                latitude: 0, longitude: 0, fullAddress: "",
                primaryLabel: "Select Location", secondaryLabel: "",
                tag: "Home", deliverability: "unknown",
              });
            }
            try {
              const { error } = await supabase.from("user_addresses").delete().eq("id", addrId);
              if (error) throw error;
            } catch (e) {
              console.warn("Delete failed — rolling back", e);
              loadSavedAddresses();
            }
          },
        },
      ]
    );
  };

  const openEdit = (addr: any) => {
    setEditTarget(addr);
    setEditLabel(addr.address);
    setEditTag((addr.tag as "home" | "work" | "other") || "home");
    setViewMode("edit");
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    const updatedAddress = editLabel.trim() || editTarget.address;
    const updatedTag = editTag;

    // Optimistic update in list
    setAddresses(prev => prev.map((a: any) =>
      a.id === editTarget.id ? { ...a, address: updatedAddress, tag: updatedTag } : a
    ));

    // Sync global store if this was active
    if (currentLocation && currentLocation.fullAddress === editTarget.address) {
      const tagValue = (updatedTag.charAt(0).toUpperCase() + updatedTag.slice(1)) as DeliveryLocationTag;
      setLocation({
        latitude: currentLocation.latitude ?? 0,
        longitude: currentLocation.longitude ?? 0,
        fullAddress: updatedAddress,
        primaryLabel: updatedTag.toUpperCase(),
        secondaryLabel: updatedAddress,
        tag: tagValue,
        deliverability: currentLocation.deliverability ?? "deliverable",
        instructions: currentLocation.instructions,
        nearbyLandmark: currentLocation.nearbyLandmark,
      });
    }

    // Go back to list immediately
    setViewMode("list");

    try {
      const { error } = await supabase
        .from("user_addresses")
        .update({ address: updatedAddress, tag: updatedTag })
        .eq("id", editTarget.id);
      if (error) throw error;
    } catch (e) {
      console.warn("Update failed — rolling back", e);
      loadSavedAddresses();
    } finally {
      setSaving(false);
    }
  };

  const getIconForTag = (tag: string) => {
    const t = tag?.toLowerCase();
    if (t === "home") return "home";
    if (t === "work") return "briefcase";
    return "map-pin";
  };

  const handleClose = () => {
    if (viewMode === "edit") {
      setViewMode("list");
    } else {
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.backdrop}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleClose} />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <View style={styles.dragPill} />

          {/* ====================== */}
          {/* LIST VIEW               */}
          {/* ====================== */}
          {viewMode === "list" && (
            <>
              <View style={styles.header}>
                <Text style={styles.title}>Select a delivery location</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
                  <Feather name="x" size={18} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Add New */}
              <TouchableOpacity activeOpacity={0.85} onPress={handleAddNew} style={styles.addNewWrap}>
                <View style={styles.addNewCard}>
                  <View style={styles.addNewIconBg}>
                    <Feather name="plus" size={22} color="#FF424C" />
                  </View>
                  <View style={styles.addNewTextWrap}>
                    <Text style={styles.addNewTitle}>+ Add new address</Text>
                    <Text style={styles.addNewSub}>Drop a pin on the map</Text>
                  </View>
                  <View style={styles.addNewArrow}>
                    <Feather name="chevron-right" size={18} color="#FF424C" />
                  </View>
                </View>
              </TouchableOpacity>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>SAVED</Text>
                <View style={styles.dividerLine} />
              </View>

              <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {loading ? (
                  <View style={styles.loaderWrap}>
                    <ActivityIndicator size="small" color="#FF424C" />
                    <Text style={styles.loaderText}>Fetching your addresses…</Text>
                  </View>
                ) : addresses.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    <View style={styles.emptyIconBg}>
                      <Feather name="map" size={28} color="#CBD5E1" />
                    </View>
                    <Text style={styles.emptyTitle}>No saved addresses</Text>
                    <Text style={styles.emptySub}>Tap "+ Add new address" to pin your first location.</Text>
                  </View>
                ) : (
                  addresses.map((addr: any) => {
                    const isSelected = currentLocation?.fullAddress === addr.address;
                    return (
                      <TouchableOpacity
                        key={addr.id}
                        activeOpacity={0.8}
                        onPress={() => handleSelect(addr)}
                        style={[styles.addrCard, isSelected && styles.addrCardActive]}
                      >
                        <View style={[styles.addrIcon, isSelected && styles.addrIconActive]}>
                          <Feather name={getIconForTag(addr.tag)} size={18} color={isSelected ? "#FF424C" : "#64748B"} />
                        </View>
                        <View style={styles.addrBody}>
                          <View style={styles.addrTopRow}>
                            <Text style={[styles.addrTag, isSelected && styles.addrTagActive]} numberOfLines={1}>
                              {addr.tag ? addr.tag.toUpperCase() : "ADDRESS"}
                            </Text>
                            {isSelected && (
                              <View style={styles.activeBadge}>
                                <Text style={styles.activeBadgeTxt}>ACTIVE</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.addrText} numberOfLines={2}>{addr.address}</Text>
                        </View>
                        <View style={styles.actionBtns}>
                          <TouchableOpacity
                            onPress={() => openEdit(addr)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
                            style={styles.editBtn}
                            activeOpacity={0.7}
                          >
                            <Feather name="edit-2" size={14} color="#4F7CFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDelete(addr.id, addr.address)}
                            hitSlop={{ top: 10, bottom: 10, left: 6, right: 10 }}
                            style={styles.deleteBtn}
                            activeOpacity={0.7}
                          >
                            <Feather name="trash-2" size={14} color="#EF4444" />
                          </TouchableOpacity>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            </>
          )}

          {/* ====================== */}
          {/* EDIT VIEW               */}
          {/* ====================== */}
          {viewMode === "edit" && editTarget && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 24 }}
            >
              {/* Header */}
              <View style={styles.header}>
                <TouchableOpacity onPress={() => setViewMode("list")} style={styles.backBtn} activeOpacity={0.8}>
                  <Feather name="arrow-left" size={18} color="#0F172A" />
                </TouchableOpacity>
                <Text style={styles.title}>Edit Address</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
                  <Feather name="x" size={18} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Location Banner */}
              <View style={styles.editBanner}>
                <Feather name="map-pin" size={16} color="#FFF" />
                <Text style={styles.editBannerText} numberOfLines={1}>
                  {editTarget.tag ? editTarget.tag.toUpperCase() : "ADDRESS"} — {editTarget.address}
                </Text>
              </View>

              {/* Hint */}
              <View style={styles.editHintCard}>
                <View style={styles.editHintIconWrap}>
                  <Feather name="info" size={15} color="#FF7A00" />
                </View>
                <Text style={styles.editHintText}>Update the details to refine your delivery location.</Text>
              </View>

              {/* Address Field */}
              <View style={styles.editInputCard}>
                <View style={styles.editInputIconWrap}>
                  <Feather name="home" size={18} color="#FF424C" />
                </View>
                <View style={styles.editInputBody}>
                  <Text style={styles.editInputLabel}>House / Flat / Block No.</Text>
                  <TextInput
                    value={editLabel}
                    onChangeText={setEditLabel}
                    placeholder="e.g. 45-54-A, Block B"
                    placeholderTextColor="#CBD5E1"
                    style={styles.editInputField}
                    selectionColor="#FF424C"
                    returnKeyType="done"
                    autoFocus
                  />
                </View>
              </View>

              {/* Save As Tag */}
              <Text style={styles.editSaveAsLabel}>SAVE THIS ADDRESS AS</Text>
              <View style={styles.editTagChipsRow}>
                {TAG_OPTIONS.map((opt) => {
                  const selected = editTag === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => setEditTag(opt.key)}
                      activeOpacity={0.85}
                      style={[
                        styles.editTagChip,
                        selected && { borderColor: opt.color, backgroundColor: `${opt.color}15` },
                      ]}
                    >
                      <Feather name={opt.icon as any} size={15} color={selected ? opt.color : "#94A3B8"} />
                      <Text style={[styles.editTagChipText, selected && { color: opt.color }]}>{opt.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Save CTA */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleSaveEdit}
                disabled={saving}
                style={styles.saveBtn}
              >
                {saving ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <>
                    <Feather name="check-circle" size={18} color="#FFF" />
                    <Text style={styles.saveBtnText}>UPDATE ADDRESS</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: height * 0.85,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 28,
  },
  dragPill: {
    width: 44,
    height: 5,
    backgroundColor: "#E2E8F0",
    borderRadius: 999,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 17,
  },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 17,
  },

  addNewWrap: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#FF424C",
    overflow: "hidden",
  },
  addNewCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 14,
    backgroundColor: "#FFF5F5",
  },
  addNewIconBg: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(255,66,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  addNewTextWrap: { flex: 1 },
  addNewTitle: { fontSize: 15, fontWeight: "800", color: "#FF424C", marginBottom: 2 },
  addNewSub: { fontSize: 12, fontWeight: "600", color: "#FF7A00", opacity: 0.85 },
  addNewArrow: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "rgba(255,66,76,0.1)",
    alignItems: "center", justifyContent: "center",
  },

  dividerRow: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 12, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#F1F5F9" },
  dividerText: { fontSize: 11, fontWeight: "800", color: "#94A3B8", letterSpacing: 1.2 },

  scrollContent: { paddingHorizontal: 16, paddingBottom: 8 },
  loaderWrap: { alignItems: "center", paddingVertical: 32, gap: 10 },
  loaderText: { color: "#94A3B8", fontSize: 13, fontWeight: "600" },
  emptyWrap: { alignItems: "center", paddingVertical: 40, gap: 8 },
  emptyIconBg: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: "#F8FAFC", borderWidth: 1, borderColor: "#E2E8F0",
    alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  emptySub: { fontSize: 13, color: "#94A3B8", fontWeight: "500", textAlign: "center", lineHeight: 18, paddingHorizontal: 20 },

  addrCard: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 14, paddingHorizontal: 12,
    borderRadius: 14, marginBottom: 8,
    borderWidth: 1, borderColor: "#F1F5F9", backgroundColor: "#FAFAFA",
  },
  addrCardActive: { borderColor: "rgba(255,66,76,0.2)", backgroundColor: "rgba(255,66,76,0.03)" },
  addrIcon: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  addrIconActive: { backgroundColor: "rgba(255,66,76,0.1)" },
  addrBody: { flex: 1 },
  addrTopRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 3 },
  addrTag: { fontSize: 13, fontWeight: "800", color: "#334155" },
  addrTagActive: { color: "#FF424C" },
  activeBadge: { backgroundColor: "rgba(255,66,76,0.1)", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  activeBadgeTxt: { fontSize: 9, fontWeight: "900", color: "#FF424C", letterSpacing: 0.5 },
  addrText: { fontSize: 13, color: "#64748B", fontWeight: "500", lineHeight: 18 },
  actionBtns: { flexDirection: "row", gap: 6, marginLeft: 8 },
  editBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: "rgba(79,124,255,0.08)",
    alignItems: "center", justifyContent: "center",
  },
  deleteBtn: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: "rgba(239,68,68,0.08)",
    alignItems: "center", justifyContent: "center",
  },

  // Edit view premium styles (old stubs removed — new ones at bottom of StyleSheet)
  saveBtn: {
    height: 52, borderRadius: 16,
    backgroundColor: "#FF424C",
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, marginHorizontal: 16, marginBottom: 4,
  },
  saveBtnText: { color: "#FFF", fontSize: 14, fontWeight: "900", letterSpacing: 0.4 },

  // Edit view premium styles
  editBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FF424C",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 14,
  },
  editBannerText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  editHintCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,122,0,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,122,0,0.2)",
    borderRadius: 14,
    padding: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 10,
  },
  editHintIconWrap: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: "rgba(255,122,0,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  editHintText: {
    flex: 1, color: "#664400",
    fontSize: 13, fontWeight: "600", lineHeight: 18,
  },
  editInputCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginHorizontal: 16,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  editInputIconWrap: {
    marginTop: 2,
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "rgba(255,66,76,0.08)",
    alignItems: "center", justifyContent: "center",
    marginRight: 12,
  },
  editInputBody: { flex: 1 },
  editInputLabel: {
    fontSize: 11, fontWeight: "800",
    color: "#94A3B8", letterSpacing: 0.6, marginBottom: 6,
  },
  editInputField: {
    fontSize: 15, fontWeight: "700",
    color: "#0F172A", paddingVertical: 0,
  },
  editSaveAsLabel: {
    marginHorizontal: 16, marginBottom: 10, marginTop: 4,
    color: "#94A3B8", fontSize: 11, fontWeight: "800", letterSpacing: 1.2,
  },
  editTagChipsRow: {
    flexDirection: "row", gap: 10,
    marginHorizontal: 16, marginBottom: 20,
  },
  editTagChip: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 12, borderRadius: 14,
    borderWidth: 1.5, borderColor: "#E2E8F0", backgroundColor: "#FAFAFA",
  },
  editTagChipText: { fontSize: 13, fontWeight: "800", color: "#94A3B8" },
});
