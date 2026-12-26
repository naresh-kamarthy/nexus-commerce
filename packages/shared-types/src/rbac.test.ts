import { describe, expect, it } from "vitest";
import {
  canAccessSeller,
  canAccessWarehouse,
  hasAdminPermission,
  hasAnyRole,
  hasPermission,
  hasScopedId,
  isOwner,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  type AccessTokenClaims,
  type Role,
} from "./index.js";

function claimsFor(
  roles: Role[],
  extra: Partial<AccessTokenClaims> = {},
): AccessTokenClaims {
  return {
    sub: "507f1f77bcf86cd799439011",
    roles,
    tokenVersion: 0,
    iss: "nexus-auth",
    aud: "nexus-platform",
    iat: 0,
    exp: 0,
    ...extra,
  };
}

describe("RBAC permission matrix", () => {
  it("grants customers self-service capabilities only", () => {
    const claims = claimsFor(["CUSTOMER"]);
    expect(hasPermission(claims, "catalog.read")).toBe(true);
    expect(hasPermission(claims, "cart.write.own")).toBe(true);
    expect(hasPermission(claims, "orders.read.own")).toBe(true);
    expect(hasPermission(claims, "products.write")).toBe(false);
    expect(hasPermission(claims, "sellers.approve")).toBe(false);
    expect(hasPermission(claims, "inventory.adjust")).toBe(false);
  });

  it("grants sellers catalog/order capabilities without approval rights", () => {
    const claims = claimsFor(["SELLER"], { sellerIds: ["507f1f77bcf86cd799439012"] });
    expect(hasPermission(claims, "products.write")).toBe(true);
    expect(hasPermission(claims, "orders.read.store")).toBe(true);
    expect(hasPermission(claims, "commissions.read.own")).toBe(true);
    expect(hasPermission(claims, "sellers.approve")).toBe(false);
    expect(hasPermission(claims, "inventory.adjust")).toBe(false);
  });

  it("scopes warehouse managers to inventory capabilities", () => {
    const claims = claimsFor(["WAREHOUSE_MANAGER"], { warehouseIds: ["507f1f77bcf86cd799439013"] });
    expect(hasPermission(claims, "inventory.read")).toBe(true);
    expect(hasPermission(claims, "inventory.adjust")).toBe(true);
    expect(hasPermission(claims, "warehouses.manage.assigned")).toBe(true);
    expect(hasPermission(claims, "products.write")).toBe(false);
    expect(hasPermission(claims, "sellers.approve")).toBe(false);
  });

  it("grants admins the full resource permission set", () => {
    const claims = claimsFor(["ADMIN"]);
    for (const permission of PERMISSIONS) {
      expect(hasPermission(claims, permission)).toBe(true);
    }
    expect(new Set(ROLE_PERMISSIONS.ADMIN)).toEqual(new Set(PERMISSIONS));
  });

  it("keeps elevated admin flags separate from the ADMIN role", () => {
    const admin = claimsFor(["ADMIN"]);
    expect(hasPermission(admin, "platform.config")).toBe(false);
    expect(hasAdminPermission(admin, "platform.config")).toBe(false);

    const superAdmin = claimsFor(["ADMIN"], { adminPermissions: ["platform.config"] });
    expect(hasPermission(superAdmin, "platform.config")).toBe(true);
    expect(hasAdminPermission(superAdmin, "platform.config")).toBe(true);
  });
});

describe("RBAC ownership helpers", () => {
  it("checks role and scoped membership helpers", () => {
    const seller = claimsFor(["SELLER"], { sellerIds: ["seller-1"] });
    const warehouse = claimsFor(["WAREHOUSE_MANAGER"], { warehouseIds: ["wh-1"] });

    expect(hasAnyRole(seller, ["SELLER", "ADMIN"])).toBe(true);
    expect(hasAnyRole(seller, ["ADMIN"])).toBe(false);
    expect(isOwner(seller, seller.sub)).toBe(true);
    expect(isOwner(seller, "other-user")).toBe(false);
    expect(hasScopedId(seller, "sellerIds", "seller-1")).toBe(true);
    expect(hasScopedId(seller, "sellerIds", "seller-2")).toBe(false);

    expect(canAccessSeller(seller, "seller-1")).toBe(true);
    expect(canAccessSeller(seller, "seller-2")).toBe(false);
    expect(canAccessSeller(claimsFor(["ADMIN"]), "seller-2")).toBe(true);

    expect(canAccessWarehouse(warehouse, "wh-1")).toBe(true);
    expect(canAccessWarehouse(warehouse, "wh-2")).toBe(false);
    expect(canAccessWarehouse(seller, "wh-1")).toBe(false);
    expect(canAccessWarehouse(claimsFor(["ADMIN"]), "wh-2")).toBe(true);
  });
});
