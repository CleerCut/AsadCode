"use client";

import DashboardLayout from "@/common/layouts/dashboard-layout";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Copy,
  Globe,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import useUserDetail from "./use-user-detail.hook";

const ICON_TONE = "bg-indigo-100 text-indigo-600";
const FIELD_BOX = "rounded-lg border border-gray-100 bg-gray-100";

const PILL_TONES = {
  gray: "bg-gray-100 text-gray-700",
  green: "bg-green-100 text-green-800",
  blue: "bg-blue-100 text-blue-800",
  purple: "bg-purple-100 text-purple-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  sky: "bg-sky-100 text-sky-800",
  violet: "bg-violet-100 text-violet-800",
};

function Pill({ children, tone = "gray" }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${PILL_TONES[tone] || PILL_TONES.gray}`}>
      {children}
    </span>
  );
}

function campaignTone(label) {
  const value = String(label || "").toLowerCase();
  if (value.includes("incomplete") || value.includes("pending") || value.includes("draft")) return "amber";
  if (value.includes("reject") || value.includes("cancel") || value.includes("block")) return "red";
  if (value.includes("negot")) return "violet";
  if (value.includes("hired") || value.includes("active") || value.includes("complete")) return "green";
  return "sky";
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-500">{label}</p>
          <p className="mt-1 truncate text-sm font-semibold text-gray-900 sm:text-base">{value || "—"}</p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${ICON_TONE}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      </div>
    </div>
  );
}

function Box({ icon: Icon, title, action, children, className = "" }) {
  return (
    <section className={`overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm ${className}`}>
      <div className="flex items-center justify-between gap-3 bg-primary px-4 py-3 text-white sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
            <Icon className="h-4 w-4" aria-hidden />
          </div>
          <h2 className="truncate text-sm font-semibold text-white">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function InfoTile({ icon: Icon, label, value, href }) {
  return (
    <div className={`${FIELD_BOX} px-3 py-3`}>
      <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
        <Icon className="h-3.5 w-3.5 text-indigo-500" aria-hidden />
        {label}
      </div>
      {href && value ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block break-all text-sm font-medium text-indigo-600 hover:underline"
        >
          {value}
        </a>
      ) : (
        <p className="mt-1 break-words text-sm font-medium text-gray-900">{value || "—"}</p>
      )}
    </div>
  );
}

function SkeletonBlock({ className = "" }) {
  return <div className={`animate-pulse rounded-md bg-gray-200 ${className}`} />;
}

function SectionSkeleton({ tiles = 4 }) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-2.5 bg-primary px-4 py-3 sm:px-5">
        <SkeletonBlock className="h-8 w-8 !rounded-full !bg-white/30" />
        <SkeletonBlock className="h-4 w-28 !bg-white/40" />
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
        {Array.from({ length: tiles }).map((_, index) => (
          <div key={index} className="rounded-lg border border-gray-100 bg-gray-100 px-3 py-3">
            <SkeletonBlock className="h-3 w-16" />
            <SkeletonBlock className="mt-2 h-4 w-3/4" />
          </div>
        ))}
      </div>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <>
      <div className="flex items-center gap-3 rounded-xl bg-indigo-600 px-4 py-5 sm:px-6">
        <SkeletonBlock className="h-9 w-20 !bg-white/25" />
        <SkeletonBlock className="h-14 w-14 !rounded-full !bg-white/30" />
        <div className="min-w-0 flex-1 space-y-2">
          <SkeletonBlock className="h-6 w-48 max-w-full !bg-white/40" />
          <SkeletonBlock className="h-4 w-64 max-w-full !bg-white/25" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <SkeletonBlock className="h-3 w-16" />
            <SkeletonBlock className="mt-3 h-5 w-24" />
          </div>
        ))}
      </div>
      <div className="space-y-4">
        <SectionSkeleton tiles={4} />
        <SectionSkeleton tiles={4} />
      </div>
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="bg-primary px-4 py-3 sm:px-5">
          <SkeletonBlock className="h-4 w-40 !bg-white/40" />
        </div>
        <div className="bg-primary/10 px-4 py-3 sm:px-5">
          <SkeletonBlock className="h-3 w-full !bg-primary/20" />
        </div>
        <div className="space-y-3 p-4 sm:p-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <SkeletonBlock className="h-7 w-7 rounded-full" />
              <SkeletonBlock className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function UserDetail() {
  const { isLoading, isError, message, view, goBack, copyAddress, addressCopied } = useUserDetail();
  const shippingValue = (label) => view?.shipping.find((row) => row.label === label)?.value || "";

  return (
    <DashboardLayout>
      <div className="w-full min-w-0 space-y-4">
        {isLoading ? <DetailSkeleton /> : null}

        {!isLoading && isError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{message}</div>
        ) : null}

        {!isLoading && !isError && view ? (
          <>
        <section className="overflow-hidden rounded-xl border border-indigo-700 bg-indigo-600 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={goBack}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-white/40 bg-white/15 px-3 text-sm font-medium text-white hover:bg-white/25"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Users
              </button>
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-lg font-bold text-indigo-700">
                {view?.initials || "U"}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold text-white sm:text-2xl">
                  {view?.name || "User details"}
                </h1>
                <p className="truncate text-sm font-medium text-white/90">
                  {view?.email || "Profile, shipping address, and campaigns"}
                </p>
              </div>
            </div>
          </div>
        </section>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5">
              <Stat icon={ShieldCheck} label="Role" value={view.role} />
              <Stat icon={Sparkles} label="Status" value={view.status} />
              <Stat icon={Calendar} label="Joined" value={view.joined} />
              <Stat icon={UserRound} label="Onboarding" value={view.onboarding} />
              <Stat icon={Megaphone} label="Campaigns" value={String(view.campaigns.length)} />
            </div>

            <div className={`items-start gap-4 ${view.isCreator ? "grid lg:grid-cols-2" : "space-y-4"}`}>
              <div className="space-y-4">
              <Box icon={Mail} title="Account">
                <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                  <InfoTile icon={Mail} label="Email" value={view.email} />
                  <InfoTile icon={MapPin} label="Location" value={view.location} />
                  <InfoTile icon={Calendar} label="Date of birth" value={view.dateOfBirth} />
                  <InfoTile icon={ShieldCheck} label="Onboarding" value={view.onboarding} />
                </div>
              </Box>

              {view.isBrand ? (
                <Box icon={Building2} title="Brand">
                  <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                    <InfoTile icon={Building2} label="Brand name" value={view.brandName} />
                    <InfoTile icon={MapPin} label="Location" value={view.brandLocation} />
                    <div className="sm:col-span-2">
                      <InfoTile icon={Globe} label="Website" value={view.website} href={view.websiteHref} />
                    </div>
                    <div className={`${FIELD_BOX} px-3 py-3 sm:col-span-2`}>
                      <p className="text-xs font-medium text-gray-500">Description</p>
                      <p className="mt-1 text-sm leading-6 text-gray-900">{view.brandDescription || "—"}</p>
                    </div>
                  </div>
                </Box>
              ) : null}

              {view.isCreator ? (
                <Box icon={Sparkles} title="Creator profile">
                  <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                    <InfoTile icon={UserRound} label="Creator type" value={view.creatorType} />
                    <InfoTile
                      icon={Users}
                      label="Followers"
                      value={view.followers != null ? Number(view.followers).toLocaleString() : ""}
                    />
                    <div className={`${FIELD_BOX} px-3 py-3 sm:col-span-2`}>
                      <p className="text-xs font-medium text-gray-500">Bio</p>
                      <p className="mt-1 text-sm leading-6 text-gray-900">{view.bio || "—"}</p>
                    </div>
                  </div>
                  {view.niches.length > 0 ? (
                    <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-5 sm:pb-5">
                      {view.niches.map((niche) => (
                        <span key={niche} className="rounded-md border border-primary/15 bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                          {niche}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </Box>
              ) : null}
              </div>

              {view.isCreator ? (
                <Box
                  icon={MapPin}
                  title="Shipping address"
                  action={
                    view.hasShipping ? (
                      <button
                        type="button"
                        onClick={copyAddress}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/40 bg-white/15 px-2.5 text-xs font-medium text-white hover:bg-white/25"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden />
                        {addressCopied ? "Copied" : "Copy"}
                      </button>
                    ) : null
                  }
                >
                  <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                    <div className="sm:col-span-2">
                      <InfoTile icon={MapPin} label="Street" value={shippingValue("Street")} />
                    </div>
                    <InfoTile icon={MapPin} label="Address line 2" value={shippingValue("Address line 2")} />
                    <InfoTile icon={MapPin} label="Address line 3" value={shippingValue("Address line 3")} />
                    <InfoTile icon={Building2} label="City" value={shippingValue("City")} />
                    <InfoTile icon={MapPin} label="State" value={shippingValue("State")} />
                    <InfoTile icon={MapPin} label="Postal code" value={shippingValue("Postal code")} />
                    <InfoTile icon={Globe} label="Country" value={shippingValue("Country")} />
                    <div className="sm:col-span-2">
                      <InfoTile icon={Phone} label="Mobile" value={shippingValue("Mobile")} />
                    </div>
                  </div>
                </Box>
              ) : null}
            </div>

            {view.campaignHeading ? (
              <Box
                icon={Megaphone}
                title={view.campaignHeading}
                action={
                  <span className="rounded-md border border-white/30 bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
                    {view.campaigns.length}
                  </span>
                }
              >
                {view.campaigns.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-gray-500">No campaigns yet.</p>
                ) : (
                  <div className="overflow-x-auto bg-white">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead className="border-b border-primary/10 bg-primary/10 text-xs font-medium text-gray-700">
                        <tr>
                          <th className="px-4 py-3 font-medium sm:px-5">Campaign</th>
                          {view.isCreator ? <th className="px-4 py-3 font-medium">Brand</th> : null}
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {view.campaigns.map((campaign) => {
                          const statusLabel = campaign.participationStatus || campaign.campaignStatus;
                          return (
                            <tr key={campaign.id} className="border-b border-gray-200 last:border-b-0">
                              <td className="px-4 py-3 font-medium text-gray-900 sm:px-5">
                                <span className="inline-flex items-center gap-2">
                                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                                    <Megaphone className="h-3.5 w-3.5" aria-hidden />
                                  </span>
                                  {campaign.title}
                                </span>
                              </td>
                              {view.isCreator ? (
                                <td className="px-4 py-3 text-gray-600">{campaign.brandName || "—"}</td>
                              ) : null}
                              <td className="px-4 py-3">
                                {statusLabel ? <Pill tone={campaignTone(statusLabel)}>{statusLabel}</Pill> : "—"}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {[campaign.campaignType, campaign.collaborationType].filter(Boolean).join(" · ") || "—"}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-gray-600">{campaign.activityAt}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Box>
            ) : null}
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}

export default UserDetail;
