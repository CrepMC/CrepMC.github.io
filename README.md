# CrepMC.github.io

Trang cá nhân và blog bằng HTML, CSS và JavaScript thuần. GitHub Pages phục vụ các tệp tĩnh. Node.js chỉ dùng để cập nhật dữ liệu tìm kiếm.

```text
index.html                  # Trang chủ và intro
404.html                    # Trang lỗi GitHub Pages
blog/index.html             # /blog/
Search/index.html           # /Search/
assets/
  css/                      # Giao diện chung và từng trang
  js/blog-posts.js          # Nội dung và slug bài viết
  js/search.js              # Giao diện kết quả và bộ lọc
  images/                   # Favicon, nền và ảnh
  video/intro.mp4           # Video intro
search-index.json           # Chỉ mục mẫu dùng ngay khi xem local
tools/build-search.mjs      # Tạo chỉ mục trên runner
.github/workflows/build-search.yml
```

## Chạy trên GitHub Pages

Trong repo **CrepMC/CrepMC.github.io**, mở **Settings → Pages → Build and deployment → Source** và chọn **GitHub Actions**. Sau khi đưa thay đổi lên nhánh `main`, chạy **Actions → Update search and deploy Pages → Run workflow** nếu muốn kiểm tra ngay. Workflow cũng chạy khi push vào `main` và được lên lịch mỗi ngày lúc 00:17 giờ Việt Nam. [Tài liệu GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow)

Workflow dùng `actions/configure-pages`, `actions/upload-pages-artifact` và `actions/deploy-pages` chính thức. Nó tạo `search-index.json` trong bản xuất bản của site, rồi tải toàn bộ tệp tĩnh lên Pages. Không cần PAT riêng. `GITHUB_TOKEN` chỉ dùng để đọc GitHub API trong job tạo chỉ mục. Job triển khai có quyền Pages, không ghi commit vào `main`. [Quyền và hành vi của GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)

## Chỉ mục tìm kiếm

Ô tìm kiếm trên header chuyển từ khóa sang `/Search/?q=...`. Trang kết quả đọc `/search-index.json`, hỗ trợ tiếng Việt không dấu và lọc theo repo.

- Trang chính và blog được lập chỉ mục từ phiên bản đang đưa lên Pages. Bài blog dùng slug trong `assets/js/blog-posts.js`.
- Script liệt kê repo công khai của chủ site có bật Pages, xử lý phân trang và tìm tệp HTML trong cây Git. Nếu GitHub cấp thông tin nguồn Pages thì dùng nhánh và thư mục đó. Khi không đọc được nguồn, thử nhánh mặc định và `gh-pages`, cùng các thư mục chứa bản xuất bản thường gặp.
- Chỉ đưa URL dự án trả về HTML công khai vào kết quả. Loại trang 404 và thư mục thư viện. Tuyến chỉ do JavaScript tạo và không có tệp HTML tương ứng có thể không xuất hiện.
- Nếu GitHub API gặp lỗi tạm thời, workflow dừng trước khi triển khai để bản đang chạy vẫn phục vụ được. Trình duyệt chỉ đọc JSON, không gọi GitHub API.

Dùng một máy chủ tĩnh ở thư mục gốc để xem local vì trang tìm kiếm tải JSON bằng HTTP. Để làm mới chỉ mục mẫu, dùng Node.js 24 và chạy `node tools/build-search.mjs`. Tùy chọn `--local-only` chỉ tạo mục cho site chính và blog mà không gọi GitHub.

Nền núi và hình lá tại `assets/images/` là bản sao của `sidebar-bg.png` và `leaf.svg` từ [bộ tài nguyên CodePen đã được dùng trên site](https://s3-us-west-2.amazonaws.com/s.cdpn.io/125707/sidebar-bg.png). Intro chỉ hiện lần đầu trong mỗi phiên tab, có nút **Bỏ qua** và tự mở trang khi video tải hoặc phát không được.
