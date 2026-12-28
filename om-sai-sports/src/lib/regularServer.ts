import { getSupabaseServer } from "./supabaseServer";
import { createPortalToken, hashPin, normalizePin, verifyPin, isValidPin } from "./regularPortal";
import { parseRoster } from "./regularRoster";
import type {
  RegularCustomer,
  RegularCustomerJersey,
  RegularOrder,
  RegularOrderPlayer,
  RegularOrderWithDetails,
  RosterPlayerInput,
} from "./regularTypes";

type CustomerRow = RegularCustomer & {
  pin_hash?: string;
  pin_failed_attempts?: number;
  pin_locked_until?: string | null;
};

const CUSTOMER_PUBLIC_FIELDS = "id,name,phone,portal_token,is_active,notes,created_at,updated_at";
const JERSEY_FIELDS = "id,customer_id,name,image_url,model,notes,has_player_names,sort_order,created_at";
const ORDER_FIELDS = "id,customer_id,jersey_id,status,half_sleeve_count,full_sleeve_count,total_pieces,roster_text,customer_note,admin_note,created_at,updated_at";
const PLAYER_FIELDS = "id,order_id,player_name,jersey_number,size,sort_order,created_at";

function cleanText(value: unknown, max = 500) {
  return String(value ?? "").trim().slice(0, max);
}

function cleanInt(value: unknown) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

export async function getCustomerByToken(token: string) {
  const db = getSupabaseServer();
  const { data, error } = await db
    .from("regular_customers")
    .select(`${CUSTOMER_PUBLIC_FIELDS},pin_hash,pin_failed_attempts,pin_locked_until`)
    .eq("portal_token", token)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as CustomerRow | null) ?? null;
}

export async function getPortalCustomerData(token: string) {
  const customer = await getCustomerByToken(token);
  if (!customer || !customer.is_active) return null;
  const db = getSupabaseServer();
  const { data: jerseys, error } = await db
    .from("regular_customer_jerseys")
    .select(JERSEY_FIELDS)
    .eq("customer_id", customer.id)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return {
    customer: {
      id: customer.id,
      name: customer.name,
      phone: customer.phone || "",
    },
    jerseys: ((jerseys as RegularCustomerJersey[] | null) ?? []).map((j) => ({
      id: j.id,
      name: j.name,
      image_url: j.image_url || "",
      model: j.model || "collar",
      notes: j.notes || "",
      has_player_names: j.has_player_names !== false,
    })),
  };
}

export async function verifyCustomerPin(token: string, pin: string) {
  const db = getSupabaseServer();
  const customer = await getCustomerByToken(token);
  if (!customer || !customer.is_active) {
    return { ok: false as const, error: "Invalid link or customer not found." };
  }

  const lockedUntil = customer.pin_locked_until ? new Date(customer.pin_locked_until).getTime() : 0;
  if (lockedUntil && lockedUntil > Date.now()) {
    return { ok: false as const, error: "Too many attempts. Try again later." };
  }

  const ok = isValidPin(normalizePin(pin)) && verifyPin(pin, customer.pin_hash || "");
  if (!ok) {
    const attempts = Number(customer.pin_failed_attempts || 0) + 1;
    const patch: Record<string, unknown> = {
      pin_failed_attempts: attempts,
      updated_at: new Date().toISOString(),
    };
    if (attempts >= 8) {
      patch.pin_locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      patch.pin_failed_attempts = 0;
    }
    await db.from("regular_customers").update(patch).eq("id", customer.id);
    return { ok: false as const, error: "Wrong PIN." };
  }

  await db
    .from("regular_customers")
    .update({ pin_failed_attempts: 0, pin_locked_until: null, updated_at: new Date().toISOString() })
    .eq("id", customer.id);

  return {
    ok: true as const,
    customer: { id: customer.id, name: customer.name, portal_token: customer.portal_token },
  };
}

export async function createRegularOrder(input: {
  token: string;
  jersey_id: string;
  half_sleeve_count: unknown;
  full_sleeve_count: unknown;
  roster_text: unknown;
  customer_note?: unknown;
  players?: RosterPlayerInput[];
}) {
  const db = getSupabaseServer();
  const customer = await getCustomerByToken(input.token);
  if (!customer || !customer.is_active) throw new Error("Customer not found.");

  const jerseyId = cleanText(input.jersey_id, 100);
  const { data: jersey, error: jerseyError } = await db
    .from("regular_customer_jerseys")
    .select(JERSEY_FIELDS)
    .eq("id", jerseyId)
    .eq("customer_id", customer.id)
    .maybeSingle();
  if (jerseyError) throw new Error(jerseyError.message);
  if (!jersey) throw new Error("Selected jersey was not found for this customer.");

  const half = cleanInt(input.half_sleeve_count);
  const full = cleanInt(input.full_sleeve_count);
  const rosterText = cleanText(input.roster_text, 20000);
  const note = cleanText(input.customer_note, 1000);
  const numberOnly = (jersey as RegularCustomerJersey).has_player_names === false;
  const parsedPlayers = (input.players?.length ? input.players : parseRoster(rosterText, { numberOnly }))
    .map((p) => ({
      player_name: numberOnly ? "" : cleanText(p.player_name, 120),
      jersey_number: cleanText(p.jersey_number, 20),
      size: cleanText(p.size, 20).toUpperCase(),
    }))
    .filter((p) => p.player_name || p.jersey_number || p.size);

  if (!half && !full && parsedPlayers.length === 0) {
    throw new Error("Add pieces or roster details before submitting.");
  }
  const totalPieces = half + full || parsedPlayers.length;

  const { data: order, error: orderError } = await db
    .from("regular_orders")
    .insert({
      customer_id: customer.id,
      jersey_id: jerseyId,
      status: "new",
      half_sleeve_count: half,
      full_sleeve_count: full,
      total_pieces: totalPieces,
      roster_text: rosterText,
      customer_note: note,
      admin_note: "",
      updated_at: new Date().toISOString(),
    })
    .select(ORDER_FIELDS)
    .single();
  if (orderError) throw new Error(orderError.message);

  if (parsedPlayers.length > 0) {
    const rows = parsedPlayers.map((p, index) => ({ order_id: (order as RegularOrder).id, ...p, sort_order: index }));
    const { error: playersError } = await db.from("regular_order_players").insert(rows);
    if (playersError) throw new Error(playersError.message);
  }

  return {
    order: order as RegularOrder,
    customer: { id: customer.id, name: customer.name, phone: customer.phone || "" },
    jersey: jersey as RegularCustomerJersey,
    playersCount: parsedPlayers.length,
  };
}

export async function listAdminCustomers() {
  const db = getSupabaseServer();
  const { data: customers, error } = await db
    .from("regular_customers")
    .select(CUSTOMER_PUBLIC_FIELDS)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const { data: jerseys, error: jerseysError } = await db
    .from("regular_customer_jerseys")
    .select(JERSEY_FIELDS)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (jerseysError) throw new Error(jerseysError.message);
  const { data: balances, error: balError } = await db
    .from("customer_balances")
    .select("customer_id,amount,note,updated_at");
  if (balError) throw new Error(balError.message);

  const jerseyList = (jerseys as RegularCustomerJersey[] | null) ?? [];
  const balanceList = ((balances as { customer_id: string; amount: number; note: string; updated_at: string }[] | null) ?? []);
  return ((customers as RegularCustomer[] | null) ?? []).map((c) => ({
    ...c,
    jerseys: jerseyList.filter((j) => j.customer_id === c.id),
    balance: balanceList.find((b) => b.customer_id === c.id) ?? null,
  }));
}

export async function createAdminCustomer(input: { name: unknown; phone?: unknown; notes?: unknown; pin: unknown }) {
  const name = cleanText(input.name, 120);
  const phone = cleanText(input.phone, 30);
  const notes = cleanText(input.notes, 1000);
  const pin = normalizePin(String(input.pin ?? ""));
  if (!name) throw new Error("Customer name is required.");
  if (!isValidPin(pin)) throw new Error("PIN must be exactly 4 digits.");

  const db = getSupabaseServer();
  const payload = {
    name,
    phone,
    notes,
    portal_token: createPortalToken(),
    pin_hash: hashPin(pin),
    pin_failed_attempts: 0,
    pin_locked_until: null,
    is_active: true,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await db.from("regular_customers").insert(payload).select(CUSTOMER_PUBLIC_FIELDS).single();
  if (error) throw new Error(error.message);
  return data as RegularCustomer;
}

export async function updateAdminCustomer(id: string, input: { name?: unknown; phone?: unknown; notes?: unknown; is_active?: unknown; pin?: unknown }) {
  const db = getSupabaseServer();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.name !== undefined) patch.name = cleanText(input.name, 120);
  if (input.phone !== undefined) patch.phone = cleanText(input.phone, 30);
  if (input.notes !== undefined) patch.notes = cleanText(input.notes, 1000);
  if (input.is_active !== undefined) patch.is_active = Boolean(input.is_active);
  if (input.pin !== undefined && String(input.pin).trim() !== "") {
    const pin = normalizePin(String(input.pin));
    if (!isValidPin(pin)) throw new Error("PIN must be exactly 4 digits.");
    patch.pin_hash = hashPin(pin);
    patch.pin_failed_attempts = 0;
    patch.pin_locked_until = null;
  }
  const { data, error } = await db
    .from("regular_customers")
    .update(patch)
    .eq("id", id)
    .select(CUSTOMER_PUBLIC_FIELDS)
    .single();
  if (error) throw new Error(error.message);
  return data as RegularCustomer;
}

export async function deleteAdminCustomer(id: string) {
  const db = getSupabaseServer();
  const { error } = await db.from("regular_customers").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createCustomerJersey(input: { customer_id: unknown; name: unknown; image_url?: unknown; model?: unknown; notes?: unknown; has_player_names?: unknown }) {
  const customer_id = cleanText(input.customer_id, 100);
  const name = cleanText(input.name, 120);
  if (!customer_id || !name) throw new Error("Customer and jersey name are required.");
  const model = input.model === "round" ? "round" : "collar";
  const db = getSupabaseServer();
  const { data, error } = await db
    .from("regular_customer_jerseys")
    .insert({
      customer_id,
      name,
      image_url: cleanText(input.image_url, 2000),
      model,
      notes: cleanText(input.notes, 1000),
      has_player_names: input.has_player_names !== false,
      sort_order: 0,
    })
    .select(JERSEY_FIELDS)
    .single();
  if (error) throw new Error(error.message);
  return data as RegularCustomerJersey;
}

export async function updateCustomerJersey(id: string, input: { name?: unknown; image_url?: unknown; model?: unknown; notes?: unknown; has_player_names?: unknown; sort_order?: unknown }) {
  const db = getSupabaseServer();
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = cleanText(input.name, 120);
  if (input.image_url !== undefined) patch.image_url = cleanText(input.image_url, 2000);
  if (input.model !== undefined) patch.model = input.model === "round" ? "round" : "collar";
  if (input.notes !== undefined) patch.notes = cleanText(input.notes, 1000);
  if (input.has_player_names !== undefined) patch.has_player_names = input.has_player_names !== false;
  if (input.sort_order !== undefined) patch.sort_order = cleanInt(input.sort_order);
  const { data, error } = await db.from("regular_customer_jerseys").update(patch).eq("id", id).select(JERSEY_FIELDS).single();
  if (error) throw new Error(error.message);
  return data as RegularCustomerJersey;
}

export async function deleteCustomerJersey(id: string) {
  const db = getSupabaseServer();
  const { error } = await db.from("regular_customer_jerseys").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export type AdminOrdersPage = {
  orders: RegularOrderWithDetails[];
  total: number;
  newCount: number;
};

/** Fetch one page of orders plus lightweight totals (no full-history download). */
export async function listAdminOrders(page = 1, pageSize = 10): Promise<AdminOrdersPage> {
  const db = getSupabaseServer();
  const safePage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);
  const safeSize = Math.max(1, Math.min(50, Number.isFinite(pageSize) ? Math.floor(pageSize) : 10));
  const from = (safePage - 1) * safeSize;

  const [{ data: orders, count, error }, { count: newCount, error: countError }] = await Promise.all([
    db
      .from("regular_orders")
      .select(ORDER_FIELDS, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, from + safeSize - 1),
    db
      .from("regular_orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
  ]);
  if (error) throw new Error(error.message);
  if (countError) throw new Error(countError.message);

  const total = count ?? 0;
  const totalNew = newCount ?? 0;
  const orderList = (orders as RegularOrder[] | null) ?? [];
  if (orderList.length === 0) return { orders: [] as RegularOrderWithDetails[], total, newCount: totalNew };

  const customerIds = [...new Set(orderList.map((o) => o.customer_id))];
  const jerseyIds = [...new Set(orderList.map((o) => o.jersey_id))];
  const orderIds = orderList.map((o) => o.id);

  const [{ data: customers }, { data: jerseys }, { data: players }] = await Promise.all([
    db.from("regular_customers").select("id,name,phone").in("id", customerIds),
    db.from("regular_customer_jerseys").select("id,name,image_url,model").in("id", jerseyIds),
    db.from("regular_order_players").select(PLAYER_FIELDS).in("order_id", orderIds).order("sort_order", { ascending: true }),
  ]);

  const customerMap = new Map(((customers as any[]) ?? []).map((c) => [c.id, c]));
  const jerseyMap = new Map(((jerseys as any[]) ?? []).map((j) => [j.id, j]));
  const playersByOrder = new Map<string, RegularOrderPlayer[]>();
  for (const player of ((players as RegularOrderPlayer[] | null) ?? [])) {
    const list = playersByOrder.get(player.order_id);
    if (list) list.push(player);
    else playersByOrder.set(player.order_id, [player]);
  }
  return {
    orders: orderList.map((o) => ({
      ...o,
      customer: customerMap.get(o.customer_id) ?? null,
      jersey: jerseyMap.get(o.jersey_id) ?? null,
      players: playersByOrder.get(o.id) ?? [],
    })),
    total,
    newCount: totalNew,
  };
}

export async function updateAdminOrder(id: string, input: { status?: unknown; admin_note?: unknown }) {
  const db = getSupabaseServer();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.status !== undefined) {
    const allowed = ["new", "seen", "in_progress", "completed", "cancelled"];
    const status = cleanText(input.status, 30);
    if (!allowed.includes(status)) throw new Error("Invalid status.");
    patch.status = status;
  }
  if (input.admin_note !== undefined) patch.admin_note = cleanText(input.admin_note, 2000);
  const { data, error } = await db.from("regular_orders").update(patch).eq("id", id).select(ORDER_FIELDS).single();
  if (error) throw new Error(error.message);
  return data as RegularOrder;
}

export async function listBalances() {
  const db = getSupabaseServer();
  const { data: customers, error } = await db.from("regular_customers").select("id,name,phone").order("name", { ascending: true });
  if (error) throw new Error(error.message);
  const { data: balances, error: balError } = await db.from("customer_balances").select("customer_id,amount,note,updated_at");
  if (balError) throw new Error(balError.message);
  const balList = ((balances as { customer_id: string; amount: number; note: string; updated_at: string }[] | null) ?? []);
  return ((customers as { id: string; name: string; phone: string }[] | null) ?? []).map((c) => ({
    customer_id: c.id,
    name: c.name,
    phone: c.phone || "",
    amount: Number(balList.find((b) => b.customer_id === c.id)?.amount ?? 0),
    note: balList.find((b) => b.customer_id === c.id)?.note ?? "",
    updated_at: balList.find((b) => b.customer_id === c.id)?.updated_at ?? null,
  }));
}

export async function upsertBalance(input: { customer_id: unknown; amount: unknown; note?: unknown }) {
  const customer_id = cleanText(input.customer_id, 100);
  const amount = Number(input.amount);
  if (!customer_id) throw new Error("Customer is required.");
  if (!Number.isFinite(amount)) throw new Error("Amount must be a number.");
  const note = cleanText(input.note, 1000);
  const db = getSupabaseServer();
  const { data, error } = await db
    .from("customer_balances")
    .upsert(
      { customer_id, amount, note, updated_at: new Date().toISOString() },
      { onConflict: "customer_id" },
    )
    .select("customer_id,amount,note,updated_at")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

