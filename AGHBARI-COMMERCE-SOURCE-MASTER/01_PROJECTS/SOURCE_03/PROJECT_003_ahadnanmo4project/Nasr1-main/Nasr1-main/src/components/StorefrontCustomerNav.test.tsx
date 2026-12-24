// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, activeProps, ...props }: {
    to: string;
    children: ReactNode;
    activeProps?: Record<string, unknown>;
    [key: string]: unknown;
  }) => <a href={to} {...props} {...(activeProps ?? {})}>{children}</a>,
}));

import { CUSTOMER_SIDE_NAV_ITEMS, StorefrontBottomNav, StorefrontHeaderAccountActions, StorefrontSideNav } from "./StorefrontCustomerNav";

afterEach(() => cleanup());

describe("customer primary navigation", () => {
  it("exposes all 24 customer destinations without staff workspaces", () => {
    render(<StorefrontSideNav open />);
    const navigation = screen.getByRole("complementary", { name: "قائمة العميل الرئيسية" });
    const links = within(navigation).getAllByRole("link");
    expect(CUSTOMER_SIDE_NAV_ITEMS).toHaveLength(24);
    expect(links).toHaveLength(24);

    const expected = [
      ["/", "الرئيسية"],
      ["/catalog", "المتجر والكتالوج"],
      ["/offers", "العروض التجارية"],
      ["/reorder", "إعادة الطلب"],
      ["/shopping-lists", "قوائم الشراء"],
      ["/wishlist", "المفضلة"],
      ["/compare", "مقارنة المنتجات"],
      ["/orders", "طلباتي"],
      ["/quotes", "عروض الأسعار"],
      ["/invoices", "فواتيري"],
      ["/payments", "دفعاتي"],
      ["/finance", "المركز المالي"],
      ["/loyalty", "محفظة نقاط الولاء"],
      ["/statement", "كشف الحساب"],
      ["/returns", "المرتجعات"],
      ["/company/members", "أعضاء وفروع المنشأة"],
      ["/company/contacts", "جهات اتصال الشركة"],
      ["/addresses", "عناوين التوصيل"],
      ["/my-devices", "أجهزتي وجلساتي"],
      ["/notifications", "التنبيهات"],
      ["/service-cases", "خدمة العملاء"],
      ["/help", "مركز المساعدة"],
      ["/profile", "حسابي وإعداداتي"],
      ["/account/password", "أمان الحساب وكلمة المرور"],
    ] as const;

    for (const [href, label] of expected) {
      const link = links.find((item) => item.getAttribute("href") === href);
      expect(link, `missing customer destination ${href}`).toBeDefined();
      expect(link).toHaveTextContent(label);
    }
    expect(navigation.querySelector('a[href^="/admin"], a[href*="supplier"], a[href*="warehouse"]')).not.toBeInTheDocument();
  });

  it("keeps the collapsed sidebar out of the accessibility tree", () => {
    const { container } = render(<StorefrontSideNav open={false} />);
    const sidebar = container.querySelector("aside.sf-side-nav");
    expect(sidebar).toHaveAttribute("aria-hidden", "true");
  });
});

describe("customer mobile navigation", () => {
  it("keeps the five customer destinations and the live cart item count", () => {
    render(<StorefrontBottomNav cartCount={3} />);
    const navigation = screen.getByRole("navigation", { name: "التنقل السفلي للعميل" });
    const links = within(navigation).getAllByRole("link");
    expect(links).toHaveLength(5);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/", "/catalog", "/orders", "/profile", "/cart",
    ]);
    expect(within(links[4]).getByText("3")).toBeInTheDocument();
  });
});


describe("customer header account actions", () => {
  it("shows the exact unread notification count accessibly to an authenticated customer", () => {
    render(<StorefrontHeaderAccountActions customerAuthenticated unreadCount={5} />);
    const notifications = screen.getByRole("link", { name: /الإشعارات .*غير مقروء/ });
    expect(notifications).toHaveAttribute("href", "/notifications");
    expect(notifications).toHaveAttribute("aria-live", "polite");
    expect(within(notifications).getByText(/^(5|٥)$/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "حسابي" })).toHaveAttribute("href", "/profile");
  });

  it("does not invent a zero unread count when the count is unavailable", () => {
    render(<StorefrontHeaderAccountActions customerAuthenticated unreadCount={null} />);
    expect(screen.getByRole("link", { name: "الإشعارات" })).toHaveAttribute("href", "/notifications");
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("does not show a notification badge for a verified zero or invalid count", () => {
    for (const unreadCount of [0, -1, 1.5, Number.NaN]) {
      const { unmount } = render(<StorefrontHeaderAccountActions customerAuthenticated unreadCount={unreadCount} />);
      const notifications = screen.getByRole("link", { name: "الإشعارات" });
      expect(within(notifications).queryByText(/^(?:0|٠)$/)).not.toBeInTheDocument();
      unmount();
    }
  });

  it("keeps labeled icon-only account actions available for compact mobile headers", () => {
    render(<StorefrontHeaderAccountActions customerAuthenticated compact unreadCount={125} />);
    const notifications = screen.getByRole("link", { name: /الإشعارات .*غير مقروء/ });
    const profile = screen.getByRole("link", { name: "حسابي" });
    expect(notifications).toHaveAttribute("href", "/notifications");
    expect(profile).toHaveAttribute("href", "/profile");
    expect(notifications.getAttribute("title")).toMatch(/(?:125|١٢٥) غير مقروء/);
    expect(within(notifications).getByText("99+")).toBeInTheDocument();
    expect(profile).toHaveAttribute("title", "حسابي");
    expect(notifications).toHaveStyle({ width: "34px", height: "34px" });
    expect(profile).toHaveStyle({ width: "34px", height: "34px" });
    expect(notifications).not.toHaveTextContent("الإشعارات");
    expect(profile).not.toHaveTextContent("حسابي");
  });

  it("does not expose customer account actions when the customer identity is not verified", () => {
    render(<StorefrontHeaderAccountActions customerAuthenticated={false} compact />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
