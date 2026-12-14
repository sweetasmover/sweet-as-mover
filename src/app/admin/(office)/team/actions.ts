"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { nzLocalToIso } from "@/lib/admin/nzTime";

const ownerOrAdmin = async () => {
  const me = await requireOffice();
  if (!["owner", "admin"].includes(me.role)) throw new Error("Only the owner or an admin can change staff and trucks.");
  return me;
};

export type AddState = { ok?: string; error?: string };

export async function addStaff(_: AddState, f: FormData): Promise<AddState> {
  await ownerOrAdmin();
  const parsed = z.object({
    full_name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().email().max(200).or(z.literal("")),
    phone: z.string().trim().max(40),
    role: z.enum(["owner", "admin", "office", "driver", "contractor"]),
  }).safeParse(Object.fromEntries(f));
  if (!parsed.success) return { error: "Please check the name, email and role." };
  const data = parsed.data;
  const sb = await userClient();
  const { error } = await sb.from("staff").insert({ ...data, email: data.email || null });
  if (error?.code === "23505") return { error: `${data.email} is already on your team.` };
  if (error) return { error: "Couldn't add that person. Please try again." };
  revalidatePath("/admin/team");
  return { ok: `${data.full_name} added.` };
}

export async function toggleStaff(f: FormData) {
  await ownerOrAdmin();
  const id = z.string().uuid().parse(f.get("id"));
  const active = f.get("active") === "true";
  const sb = await userClient();
  await sb.from("staff").update({ active }).eq("id", id);
  revalidatePath("/admin/team");
}

/** Approve a staff member who created their own account. They can sign in straight away. */
export async function approveStaff(f: FormData) {
  await ownerOrAdmin();
  const id = z.string().uuid().parse(f.get("id"));
  const role = z.enum(["admin", "office", "driver", "contractor"]).parse(f.get("role"));
  const sb = await userClient();
  await sb.from("staff").update({ pending: false, active: true, role }).eq("id", id).eq("pending", true);
  revalidatePath("/admin/team");
}

/** Decline a sign-up request. The account stays inactive with no dashboard access. */
export async function declineStaff(f: FormData) {
  await ownerOrAdmin();
  const id = z.string().uuid().parse(f.get("id"));
  const sb = await userClient();
  await sb.from("staff").update({ pending: false, active: false }).eq("id", id).eq("pending", true);
  revalidatePath("/admin/team");
}

export async function addVehicle(f: FormData) {
  await ownerOrAdmin();
  const v = z.object({
    name: z.string().trim().min(1).max(80),
    registration: z.string().trim().max(20),
    capacity_m3: z.coerce.number().min(0).max(200).optional().or(z.literal("").transform(() => undefined)),
    payload_kg: z.coerce.number().int().min(0).max(50000).optional().or(z.literal("").transform(() => undefined)),
  }).parse(Object.fromEntries(f));
  const sb = await userClient();
  await sb.from("vehicles").insert({ name: v.name, registration: v.registration || null, capacity_m3: v.capacity_m3 ?? null, payload_kg: v.payload_kg ?? null });
  revalidatePath("/admin/team");
}

/** Block a truck or staff member (maintenance, leave). Overlaps with existing jobs are rejected by the database. */
export async function addBlock(f: FormData) {
  const me = await requireOffice();
  const p = z.object({
    target: z.string().regex(/^(vehicle|staff):[0-9a-f-]{36}$/),
    kind: z.enum(["maintenance", "leave"]),
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    end: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  }).parse(Object.fromEntries(f));
  const [type, id] = p.target.split(":");
  const sb = await userClient();
  const { error } = await sb.from("reservations").insert({
    [type === "vehicle" ? "vehicle_id" : "staff_id"]: id, kind: p.kind,
    during: `[${nzLocalToIso(p.start)},${nzLocalToIso(p.end)})`,
  });
  if (error) throw new Error(error.code === "23P01" ? "That time overlaps something already booked." : "Couldn't save the block.");
  await sb.from("audit_events").insert({ actor: me.userId, event: "block_added", data: { ...p, by: me.name } });
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/team");
}

