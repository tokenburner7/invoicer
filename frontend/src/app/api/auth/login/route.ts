import { proxyAuth } from "@/lib/auth-route";

export async function POST(request: Request) {
  return proxyAuth(request, "login");
}