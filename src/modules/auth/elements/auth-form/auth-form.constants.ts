import { type AccountType } from "@/shared/constants/roles.constants";
import { UserRound, Building2 } from "lucide-react";

// constant
export const ACCOUNT_OPTIONS: { value: AccountType; title: string; text: string; icon: typeof UserRound }[] = [
  { value: "personal", title: "Personal", text: "I am booking massages as a client", icon: UserRound },
  { value: "business", title: "Business / team", text: "I run a centre and add staff", icon: Building2 },
];
