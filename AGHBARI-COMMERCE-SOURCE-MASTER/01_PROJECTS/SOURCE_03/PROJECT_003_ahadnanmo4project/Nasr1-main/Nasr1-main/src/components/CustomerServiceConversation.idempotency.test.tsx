// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {CustomerServiceConversation} from "@/components/CustomerServiceConversation";
import {fetchCustomerServiceCaseMessages} from "@/lib/customer-service-portal";
import {addCustomerServiceStaffReply,newCustomerServiceStaffReplyRequestKey} from "@/lib/customer-service-staff-reply";

vi.mock("@/lib/customer-service-portal",()=>({fetchCustomerServiceCaseMessages:vi.fn()}));
vi.mock("@/lib/customer-service-staff-reply",()=>({
 addCustomerServiceStaffReply:vi.fn(),
 newCustomerServiceStaffReplyRequestKey:vi.fn(),
}));

const CASE_ID="61000000-0000-4000-8000-000000000001";
const replyResult={
 id:"62000000-0000-4000-8000-000000000001",
 caseId:CASE_ID,
 caseCode:"CASE-A-001",
 status:"waiting_customer" as const,
 createdAt:"2026-12-10T00:00:00.000Z",
 replayed:false,
};

afterEach(()=>{
 cleanup();
});

beforeEach(()=>{
 vi.clearAllMocks();
 vi.mocked(fetchCustomerServiceCaseMessages).mockResolvedValue([]);
 vi.mocked(newCustomerServiceStaffReplyRequestKey)
  .mockReturnValueOnce("staff-reply-request-key-0001")
  .mockReturnValue("staff-reply-request-key-0002");
});

async function openConversation(){
 render(<CustomerServiceConversation caseId={CASE_ID} status="in_progress"/>);
 fireEvent.click(screen.getByRole("button",{name:/المراسلات الظاهرة للعميل/}));
 await screen.findByLabelText("رد ظاهر للعميل");
}

describe("CustomerServiceConversation staff reply recovery",()=>{
 it("reuses the same idempotency key when the RPC response is lost and the same reply is retried",async()=>{
  vi.mocked(addCustomerServiceStaffReply)
   .mockRejectedValueOnce(new Error("انقطع الاتصال"))
   .mockResolvedValueOnce(replyResult);

  await openConversation();
  const input=screen.getByLabelText("رد ظاهر للعميل");
  fireEvent.change(input,{target:{value:"تمت مراجعة طلبكم وسيتم التواصل معكم."}});
  const submit=screen.getByRole("button",{name:/إرسال الرد للعميل/});

  fireEvent.click(submit);
  await screen.findByRole("alert");
  fireEvent.click(submit);

  await waitFor(()=>expect(addCustomerServiceStaffReply).toHaveBeenCalledTimes(2));
  const [first,second]=vi.mocked(addCustomerServiceStaffReply).mock.calls.map(call=>call[0]);
  expect(first).toEqual(second);
  expect(first).toMatchObject({
   caseId:CASE_ID,
   message:"تمت مراجعة طلبكم وسيتم التواصل معكم.",
   idempotencyKey:"staff-reply-request-key-0001",
  });
  await waitFor(()=>expect(input).toHaveValue(""));
 });

 it("rotates the idempotency key when a failed reply is edited before retry",async()=>{
  vi.mocked(addCustomerServiceStaffReply)
   .mockRejectedValueOnce(new Error("انقطع الاتصال"))
   .mockResolvedValueOnce(replyResult);

  await openConversation();
  const input=screen.getByLabelText("رد ظاهر للعميل");
  fireEvent.change(input,{target:{value:"الرد الأول"}});
  const submit=screen.getByRole("button",{name:/إرسال الرد للعميل/});
  fireEvent.click(submit);
  await screen.findByRole("alert");

  fireEvent.change(input,{target:{value:"رد معدل"}});
  fireEvent.click(submit);
  await waitFor(()=>expect(addCustomerServiceStaffReply).toHaveBeenCalledTimes(2));

  const calls=vi.mocked(addCustomerServiceStaffReply).mock.calls.map(call=>call[0]);
  expect(calls[0]?.idempotencyKey).toBe("staff-reply-request-key-0001");
  expect(calls[1]?.idempotencyKey).toBe("staff-reply-request-key-0002");
  expect(calls[1]?.message).toBe("رد معدل");
 });
});
