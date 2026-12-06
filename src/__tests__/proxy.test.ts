import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";

describe("proxy route auth guard", () => {
  it("redirects unauthenticated customer route requests to /login with next param", () => {
    const req = new NextRequest("https://my-paysplit.vercel.app/dashboard?tab=overview");
    const res = proxy(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://my-paysplit.vercel.app/login?next=%2Fdashboard%3Ftab%3Doverview"
    );
  });

  it("redirects unauthenticated admin routes to /admin/login with next param", () => {
    const adminReq = new NextRequest("https://my-paysplit.vercel.app/admin");
    const adminRes = proxy(adminReq);
    expect(adminRes.status).toBe(307);
    expect(adminRes.headers.get("location")).toBe(
      "https://my-paysplit.vercel.app/admin/login?next=%2Fadmin"
    );

    const usersReq = new NextRequest("https://my-paysplit.vercel.app/admin/users");
    const usersRes = proxy(usersReq);
    expect(usersRes.status).toBe(307);
    expect(usersRes.headers.get("location")).toBe(
      "https://my-paysplit.vercel.app/admin/login?next=%2Fadmin%2Fusers"
    );
  });

  it("allows unauthenticated public admin auth pages", () => {
    const req = new NextRequest("https://my-paysplit.vercel.app/admin/login");
    const res = proxy(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("enforces strict cookie isolation between customer and admin portals", () => {
    const customerToDashboard = new NextRequest("https://my-paysplit.vercel.app/dashboard", {
      headers: { cookie: "ps_session=tok" },
    });
    expect(proxy(customerToDashboard).status).toBe(200);
    expect(proxy(customerToDashboard).headers.get("location")).toBeNull();

    const customerRefreshOnly = new NextRequest("https://my-paysplit.vercel.app/dashboard", {
      headers: { cookie: "ps_refresh=tok" },
    });
    expect(proxy(customerRefreshOnly).status).toBe(200);

    const customerToAdmin = new NextRequest("https://my-paysplit.vercel.app/admin", {
      headers: { cookie: "ps_session=tok" },
    });
    const customerToAdminRes = proxy(customerToAdmin);
    expect(customerToAdminRes.status).toBe(307);
    expect(customerToAdminRes.headers.get("location")).toBe(
      "https://my-paysplit.vercel.app/admin/login?next=%2Fadmin"
    );

    const adminToAdmin = new NextRequest("https://my-paysplit.vercel.app/admin", {
      headers: { cookie: "ps_admin_session=tok" },
    });
    expect(proxy(adminToAdmin).status).toBe(200);
    expect(proxy(adminToAdmin).headers.get("location")).toBeNull();

    const adminToDashboard = new NextRequest("https://my-paysplit.vercel.app/dashboard", {
      headers: { cookie: "ps_admin_session=tok" },
    });
    const adminToDashboardRes = proxy(adminToDashboard);
    expect(adminToDashboardRes.status).toBe(307);
    expect(adminToDashboardRes.headers.get("location")).toBe(
      "https://my-paysplit.vercel.app/login?next=%2Fdashboard"
    );
  });
});
