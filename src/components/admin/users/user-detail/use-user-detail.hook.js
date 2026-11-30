"use client";

import { formatDateOrNA } from "@/common/utils/date.utils";
import { getAdminUserOnboardingSummaryText } from "@/common/utils/users.util";
import { adminGetUserDetails } from "@/provider/features/users/users.slice";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

const SHIPPING_FIELDS = [
  ["street", "Street"],
  ["line2", "Address line 2"],
  ["line3", "Address line 3"],
  ["city", "City"],
  ["state", "State"],
  ["zipCode", "Postal code"],
  ["country", "Country"],
  ["mobile", "Mobile"],
];

function readableLabel(value) {
  if (!value) return "";
  return String(value)
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function displayName(user) {
  const name = `${user?.first_name || ""} ${user?.last_name || ""}`.trim();
  return name || user?.email || "User";
}

function locationLine(user) {
  return [user?.city, user?.state, user?.country].filter(Boolean).join(", ");
}

function websiteHref(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function shippingRows(address) {
  const source = address && typeof address === "object" ? address : {};
  return SHIPPING_FIELDS.map(([key, label]) => ({
    label,
    value: source[key] ? String(source[key]) : "",
  }));
}

function shippingText(address) {
  if (!address || typeof address !== "object") return "";
  const locality = [address.city, address.state].filter(Boolean).join(", ");
  const localityLine = [locality, address.zipCode].filter(Boolean).join(" ");
  return [address.street, address.line2, address.line3, localityLine, address.country, address.mobile]
    .filter(Boolean)
    .join("\n");
}

export default function useUserDetail() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const userId = params?.userId;
  const [addressCopied, setAddressCopied] = useState(false);
  const detailsState = useSelector((state) => state.users.getAdminUserDetails || {});
  const payload = detailsState.data;
  const user = payload?.user || null;
  const campaigns = Array.isArray(payload?.campaigns) ? payload.campaigns : [];

  useEffect(() => {
    if (!userId) return;
    dispatch(adminGetUserDetails(userId));
  }, [dispatch, userId]);

  const view = useMemo(() => {
    if (!user) return null;
    const profile = user.creator_profile || null;
    const brand = user.brand_profile || null;
    const shipping = shippingRows(profile?.shipping_address);
    const address = shippingText(profile?.shipping_address);
    const isCreator = user.role === "CREATOR";
    const isBrand = user.role === "BRAND";

    return {
      name: displayName(user),
      initials: displayName(user)
        .split(" ")
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join(""),
      email: user.email || "",
      role: user.role || "",
      status: user.is_blocked ? "Blocked" : "Active",
      isBlocked: Boolean(user.is_blocked),
      joined: formatDateOrNA(user.created_at),
      onboarding: getAdminUserOnboardingSummaryText(user),
      location: locationLine(user),
      dateOfBirth: user.date_of_birth ? formatDateOrNA(user.date_of_birth) : "",
      isCreator,
      isBrand,
      shipping,
      shippingText: address,
      hasShipping: shipping.some((row) => row.value),
      bio: profile?.bio || "",
      niches: Array.isArray(profile?.categories)
        ? profile.categories
            .map((item) =>
              typeof item === "string" ? item : item?.name || item?.label || ""
            )
            .filter(Boolean)
        : [],
      followers: profile?.total_followers ?? null,
      creatorType: readableLabel(profile?.creator_type),
      brandName: brand?.brand_name || "",
      website: brand?.website_url || "",
      websiteHref: websiteHref(brand?.website_url),
      brandDescription: brand?.company_description || "",
      brandLocation: [brand?.city, brand?.country].filter(Boolean).join(", "),
      campaignHeading: isBrand
        ? "Campaigns they run"
        : isCreator
          ? "Campaigns they are working on"
          : "",
      campaigns: campaigns.map((campaign) => ({
        id: campaign.id,
        title: campaign.title || "Untitled campaign",
        brandName: campaign.brand_name || "",
        campaignStatus: readableLabel(campaign.campaign_status),
        participationStatus: readableLabel(campaign.participation_status),
        campaignType: readableLabel(campaign.campaign_type),
        collaborationType: readableLabel(campaign.collaboration_type),
        activityAt: formatDateOrNA(campaign.activity_at),
      })),
    };
  }, [user, campaigns]);

  const goBack = () => router.push("/admin/users");

  const copyAddress = () => {
    if (!view?.shippingText || !navigator.clipboard) return;
    navigator.clipboard.writeText(view.shippingText).then(() => {
      setAddressCopied(true);
      window.setTimeout(() => setAddressCopied(false), 2000);
    }, () => {});
  };

  return {
    isLoading:
      Boolean(detailsState.isLoading) || (!detailsState.isSuccess && !detailsState.isError),
    isError: Boolean(detailsState.isError),
    message: detailsState.message || "Could not load this user.",
    view,
    goBack,
    copyAddress,
    addressCopied,
  };
}
