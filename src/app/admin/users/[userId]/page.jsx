"use client";

import Auth from "@/auth/auth.component";
import AUTH from "@/common/constants/auth.constant";
import UserDetail from "@/components/admin/users/user-detail/user-detail.component";

export default function Page() {
  return <Auth component={<UserDetail />} type={AUTH.SUPER_ADMIN} />;
}
