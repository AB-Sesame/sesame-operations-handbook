# Sesame Operations Handbook

Cẩm nang nội bộ để đội vận hành, tích hợp và QA tra cứu các nghiệp vụ Sesame. Mỗi bài ghi điều kiện bắt đầu, các bước thực hiện, API liên quan và kết quả cần kiểm tra. Các bước có ảnh Admin dùng dữ liệu minh họa.

## Mở cẩm nang

Sau khi clone, mở [index.html](index.html) bằng trình duyệt. File đã nhúng dữ liệu, ảnh, font và biểu tượng để xem ngoại tuyến.

- Mở **Tiến độ & thư viện** để xem trạng thái toàn dự án, chọn thành viên hoặc lọc danh mục theo **Có ảnh**.
- Với Lemo, thanh tiến độ lấy trạng thái riêng đã ghi trong Business Tracker. Các thành viên khác xem trạng thái của nghiệp vụ có liên quan. Mục theo dõi phân biệt việc giao riêng, việc phối hợp và hiển thị số mục có điều kiện chờ. Ngày trên trang là ngày đối chiếu dữ liệu.
- Chọn một nhóm ở thanh bên hoặc dùng `Ctrl+K` để tìm tên nghiệp vụ, API và người phụ trách.
- Mở một bài để xem từng bước, API và checklist. Bấm vào ảnh để phóng to.

## Dựng lại sau khi chỉnh nội dung

Chạy ở thư mục gốc với Node.js 22 hoặc mới hơn. Lệnh đọc các tệp trong repo và ghi lại `index.html`. Repo dùng các module có sẵn của Node.js.

```sh
node build.mjs
```

| Nơi sửa                                          | Nội dung                                                           |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| `data/`                                          | Bản chụp dữ liệu từ Business Tracker và mốc đối chiếu với mã nguồn |
| `src/workflows.txt`, `src/step-titles.txt`       | Điều kiện bắt đầu, tên bước, API và kết quả cần kiểm tra           |
| `src/admin-guides.json`, `src/illustrations.txt` | Hướng dẫn Admin có ảnh và sơ đồ minh họa cho các bài còn lại       |
| `src/template.html`, `src/handbook.js`           | Giao diện và cách hiển thị hướng dẫn                               |
| `src/progress.js`, `src/progress.css`            | Trang tiến độ dự án, thành viên và danh mục nghiệp vụ              |
| `assets/screenshots/`                            | Ảnh chụp Admin bằng dữ liệu thử                                    |

Khi đồng bộ từ Business Tracker, giữ nguyên các mã nghiệp vụ, mã API và phân công đã cập nhật trong Handbook. Các mục triển khai máy chủ đang chờ phân công ở nghiệp vụ đăng ký từ shop, xử lý đơn đổi quà và sẵn sàng vận hành. Nếu thay ảnh hướng dẫn, dùng cùng kích thước 1380 × 910 px hoặc cập nhật tọa độ đánh dấu cho ảnh mới.

## Tài nguyên

- [Giấy phép Lucide](assets/icons/LICENSE.txt)
- [Giấy phép Geist](assets/fonts/LICENSE.txt)
