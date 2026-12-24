import {beforeEach,describe,expect,it,vi} from "vitest";
import {supabase} from "@/lib/supabase";
import {
 addCustomerServiceStaffReply,
 newCustomerServiceStaffReplyRequestKey,
} from "@/lib/customer-service-staff-reply";
import {randomCaseRequestKey} from "@/lib/customer-service-cases";

vi.mock("@/lib/supabase",()=>({supabase:{rpc:vi.fn()}}));
vi.mock("@/lib/customer-service-cases",()=>({randomCaseRequestKey:vi.fn()}));

const CASE_ID="61000000-0000-4000-8000-000000000001";
const MESSAGE_ID="62000000-0000-4000-8000-000000000001";

beforeEach(()=>vi.clearAllMocks());

describe("customer-service staff reply RPC",()=>{
 it("uses the existing authenticated RPC with the same request key and validates the server result",async()=>{
  vi.mocked(supabase.rpc).mockResolvedValue({
   data:{
    id:MESSAGE_ID,case_id:CASE_ID,case_code:"CASE-A-001",
    status:"waiting_customer",created_at:"2026-12-10T00:00:00.000Z",replayed:false,
   },
   error:null,
  } as never);
  const result=await addCustomerServiceStaffReply({
   caseId:CASE_ID,message:" تمت المراجعة ",idempotencyKey:"staff-reply-request-key-0001",
  });
  expect(supabase.rpc).toHaveBeenCalledWith("add_customer_service_case_staff_message",{
   p_case_id:CASE_ID,p_message:"تمت المراجعة",p_idempotency_key:"staff-reply-request-key-0001",
  });
  expect(result).toMatchObject({id:MESSAGE_ID,caseId:CASE_ID,status:"waiting_customer",replayed:false});
 });

 it("rejects an invalid idempotency key before making a server call",async()=>{
  await expect(addCustomerServiceStaffReply({
   caseId:CASE_ID,message:"رد صالح",idempotencyKey:"short",
  })).rejects.toThrow("مفتاح إعادة المحاولة غير صالح");
  expect(supabase.rpc).not.toHaveBeenCalled();
 });

 it("uses the shared cryptographically generated case request-key helper",()=>{
  vi.mocked(randomCaseRequestKey).mockReturnValue("staff-reply-request-key-0001");
  expect(newCustomerServiceStaffReplyRequestKey()).toBe("staff-reply-request-key-0001");
 });
});
