# Payment Service (Polygon + USDT) — Non-custodial Checkout

Service cung cấp thanh toán bằng USDT trên Polygon theo mô hình tự quản (non-custodial): tạo Payment Intent, người dùng chuyển USDT → service theo dõi on-chain (ERC20 Transfer) và xác nhận.

## Tính năng
- Tạo Payment Intent với TTL và số USDT cần thanh toán
- Nhận địa chỉ tiếp nhận cố định (`TREASURY_ADDRESS`) hoặc ràng buộc `fromAddress`
- Theo dõi on-chain bằng polling logs ERC20 Transfer → xác nhận theo số block xác nhận cấu hình
- Lưu trạng thái và event (Prisma + Postgres)

## API rút gọn
- POST `/payments/intents`
- GET `/payments/:id`
- POST `/payments/:id/attach-wallet`

## Cấu hình `.env`
Xem `.env.example`. Tối thiểu:
- `DATABASE_URL` (Postgres/Neon)
- `RPC_HTTP_URL` (Polygon node)
- `USDT_CONTRACT_ADDRESS`
- `TREASURY_ADDRESS`

## Chạy dịch vụ
```bash
pnpm i
pnpm prisma:generate
pnpm prisma:migrate
pnpm dev
```

## Ghi chú kiến trúc
- Tránh tạo địa chỉ nạp mới mỗi hóa đơn (HD derivation) ở MVP; dùng `TREASURY_ADDRESS` + ràng buộc `fromAddress` và so khớp `amountToken` (có `ALLOWED_SKEW_BPS`)
- Có thể mở rộng sang địa chỉ nạp per-invoice, hoặc triển khai smart contract router để phát event `PaymentReceived(invoiceId, ...)`


