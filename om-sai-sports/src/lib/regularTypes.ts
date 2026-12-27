export type RegularCustomer = {
  id: string;
  name: string;
  phone: string;
  portal_token: string;
  is_active: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type RegularCustomerJersey = {
  id: string;
  customer_id: string;
  name: string;
  image_url: string;
  model: "collar" | "round";
  notes: string;
  has_player_names: boolean;
  sort_order: number;
  created_at: string;
};

export type RegularOrderStatus = "new" | "seen" | "in_progress" | "completed" | "cancelled";

export type RegularOrder = {
  id: string;
  customer_id: string;
  jersey_id: string;
  status: RegularOrderStatus;
  half_sleeve_count: number;
  full_sleeve_count: number;
  total_pieces: number;
  roster_text: string;
  customer_note: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
};

export type RegularOrderPlayer = {
  id: string;
  order_id: string;
  player_name: string;
  jersey_number: string;
  size: string;
  sort_order: number;
  created_at: string;
};

export type CustomerBalance = {
  customer_id: string;
  amount: number;
  note: string;
  updated_at: string;
};

export type RegularOrderWithDetails = RegularOrder & {
  customer?: Pick<RegularCustomer, "id" | "name" | "phone"> | null;
  jersey?: Pick<RegularCustomerJersey, "id" | "name" | "image_url" | "model"> | null;
  players?: RegularOrderPlayer[];
};

export type RosterPlayerInput = {
  player_name: string;
  jersey_number: string;
  size: string;
};
