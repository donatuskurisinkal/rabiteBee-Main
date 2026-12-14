import { useState } from "react";
import { useToast } from "../useToast";
import { useAuth } from "../useAuth";
import { supabase } from "../../../supabaseClient";

export type AddressTag = 'home' | 'work' | 'other';

export interface UserAddress {
  id?: string;
  address: string;
  latitude?: number;
  longitude?: number;
  tag: AddressTag;
  isDefault?: boolean;
}

export interface UserProfileData {
  firstName?: string;
  lastName?: string;
  address?: UserAddress;
}

export function useUserProfile() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const updateUserProfile = async (userData: UserProfileData) => {
    if (!user) {
      toast({
        type: "error",
        title: "Error",
        description: "You must be logged in to update your profile",
      });
      return { success: false, error: "Not authenticated" };
    }

    try {
      setIsLoading(true);
      console.log("Updating user profile with data:", userData);

      const payload: any = {
        userId: user.id,
      };

      if (userData.firstName !== undefined) payload.firstName = userData.firstName;
      if (userData.lastName !== undefined) payload.lastName = userData.lastName;

      if (userData.address) {
        payload.address = userData.address.address;
        payload.latitude = userData.address.latitude;
        payload.longitude = userData.address.longitude;
        payload.tag = userData.address.tag;
        payload.isDefault = userData.address.isDefault;

        if (userData.address.id) {
          payload.addressId = userData.address.id;
        }
      }

      const { data, error } = await supabase.functions.invoke("update-user-profile", {
        body: payload,
      });

      if (error) {
        console.error("Error updating user profile:", error);
        toast({
          type: "error",
          title: "Update Failed",
          description: error.message || "Failed to update profile",
        });
        return { success: false, error };
      }

      toast({
        type: "success",
        title: "Profile Updated",
        description: "Your profile has been updated successfully",
      });

      return { success: true, data };
    } catch (error) {
      console.error("Exception updating user profile:", error);
      toast({
        type: "error",
        title: "Error",
        description: "Something went wrong while updating your profile",
      });
      return { success: false, error };
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, updateUserProfile };
}
