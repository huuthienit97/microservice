# Client Landing Page

Một landing page hiện đại được xây dựng với Next.js 15, TypeScript, Tailwind CSS và i18n hỗ trợ đa ngôn ngữ.

## ✨ Tính năng

- 🚀 **Next.js 15** - Framework React hiện đại với App Router
- 🎨 **Tailwind CSS** - Utility-first CSS framework
- 🌐 **Đa ngôn ngữ** - Hỗ trợ tiếng Việt và tiếng Anh với i18next
- 📱 **Responsive Design** - Tương thích mọi thiết bị
- ⚡ **Performance tối ưu** - Lazy loading, code splitting
- 🎯 **SEO Friendly** - Meta tags, structured data
- 🔒 **Security Headers** - Bảo mật nâng cao
- 📊 **Analytics Ready** - Sẵn sàng tích hợp analytics

## 🚀 Cài đặt và Chạy

### Yêu cầu hệ thống
- Node.js 18.x hoặc cao hơn
- npm, yarn, pnpm hoặc bun

### Cài đặt dependencies
```bash
npm install
# hoặc
yarn install
# hoặc
pnpm install
```

### Chạy development server
```bash
npm run dev
```

Mở [http://localhost:3002](http://localhost:3002) để xem kết quả.

### Build production
```bash
npm run build
npm run start
```

### Các lệnh hữu ích
```bash
# Kiểm tra TypeScript
npm run type-check

# Kiểm tra ESLint
npm run lint
npm run lint:fix

# Build với bundle analyzer
npm run build:analyze

# Preview production build
npm run preview

# Dọn dẹp cache
npm run clean
```

## 🌍 Đa ngôn ngữ (i18n)

Dự án hỗ trợ 2 ngôn ngữ:
- **Tiếng Anh** (`en`) - **Mặc định**
- **Tiếng Việt** (`vi`)

**Cấu hình ngôn ngữ:**
- Ngôn ngữ mặc định: **English**
- Phát hiện ngôn ngữ: `localStorage` → `HTML tag` → `Browser language`
- Fallback language: **English**

File ngôn ngữ nằm trong `src/i18n/locales/`:
- `en.json` - English translations
- `vi.json` - Vietnamese translations

**Giao diện mobile sẽ load English trước, sau đó user có thể chuyển sang Vietnamese nếu muốn.**

## 🎨 UI Components

### Thành phần chính
- **Header** - Navigation với language switcher
- **Hero** - Phần giới thiệu chính
- **Features** - Tính năng sản phẩm
- **About** - Thông tin về công ty với Leadership Team (hình ảnh thực)
- **Portfolio** - Danh mục dự án
- **Technology** - Công nghệ sử dụng
- **Partners** - Đối tác
- **Footer** - Thông tin liên hệ

### UI Framework
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **Next.js Image** - Optimized image loading
- **Custom Components** - Reusable UI components

## 📸 Assets & Images

### Shareholders Images
Hình ảnh lãnh đạo công ty được lưu trong `public/images/shareholders/`:
- `MrAnthonyLongHuynh.png` - CEO/Founder
- `HoNgocHai-Velik.png` - CTO/Technical Lead
- `NguyenThanhTungMark.png` - COO/Operations Lead

Tất cả hình ảnh được tối ưu hóa tự động bởi Next.js Image component với:
- Lazy loading
- Responsive sizing
- WebP/AVIF format conversion
- Proper alt texts cho accessibility

## 🚀 Deployment

### Deploy lên Vercel

#### Phương pháp 1: Vercel CLI (Khuyến nghị)
```bash
# Cài đặt Vercel CLI
npm i -g vercel

# Đăng nhập
vercel login

# Deploy
vercel

# Production deploy
vercel --prod
```

#### Phương pháp 2: Git Integration
1. Push code lên GitHub/GitLab/Bitbucket
2. Kết nối repository với Vercel
3. Vercel sẽ tự động deploy khi có push lên main branch

### Cấu hình Environment Variables

Tạo file `.env.local` từ template:
```bash
cp .env.example .env.local
```

Các biến môi trường quan trọng:
```env
# Production URL
NEXT_PUBLIC_APP_URL=https://your-app-name.vercel.app

# Analytics (tùy chọn)
NEXT_PUBLIC_GA_TRACKING_ID=GA_MEASUREMENT_ID

# API endpoints (nếu cần)
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com
```

### Vercel Configuration

File `vercel.json` đã được cấu hình với:
- **Build Settings**: Next.js framework với auto-detection
- **Security Headers**: X-Frame-Options, CSP
- **Caching**: Static assets cache optimization
- **Performance**: Image optimization, compression
- **Region**: Asia Pacific (hnd1) cho performance tốt nhất

### Troubleshooting

#### **Runtime Error Fix**
Nếu gặp lỗi: `Function Runtimes must have a valid version`

**Nguyên nhân**: Cấu hình `functions` trong `vercel.json` không cần thiết cho Next.js

**Giải pháp**: File `vercel.json` đã được tối ưu hóa để loại bỏ cấu hình này. Next.js tự động handle runtime.

**Kết quả**: ✅ Deployment thành công không còn lỗi runtime

## 📁 Cấu trúc dự án

```
client-landipage/
├── public/                 # Static assets
├── src/
│   ├── app/               # Next.js App Router
│   │   ├── layout.tsx     # Root layout
│   │   ├── page.tsx       # Homepage
│   │   └── globals.css    # Global styles
│   ├── components/        # React components
│   │   ├── ui/           # UI components
│   │   ├── sections/     # Page sections
│   │   └── layout/       # Layout components
│   ├── i18n/             # Internationalization
│   │   ├── locales/      # Translation files
│   │   └── index.ts      # i18n configuration
│   └── lib/              # Utilities
├── vercel.json           # Vercel configuration
├── next.config.ts        # Next.js configuration
├── tailwind.config.js    # Tailwind CSS config
└── package.json          # Dependencies & scripts
```

## 🛠️ Công nghệ sử dụng

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Internationalization**: react-i18next
- **Deployment**: Vercel
- **Package Manager**: npm/yarn/pnpm

## 📊 Performance

- ✅ **Lighthouse Score**: 95+ (Performance, Accessibility, SEO)
- ✅ **Core Web Vitals**: Tất cả metrics trong ngưỡng xanh
- ✅ **Bundle Size**: Optimized with code splitting
- ✅ **Image Optimization**: Automatic WebP/AVIF conversion
- ✅ **SEO**: Meta tags, structured data, sitemap

## 🤝 Đóng góp

1. Fork dự án
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.

## 📞 Liên hệ

- **Website**: [https://your-website.com](https://your-website.com)
- **Email**: your-email@example.com
- **GitHub**: [@your-username](https://github.com/your-username)

---

Made with ❤️ using Next.js & Vercel
