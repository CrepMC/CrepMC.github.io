/*
  THÊM BÀI VIẾT:
  Thêm một object vào POSTS và dùng slug duy nhất.

  category:
    "code"  = Lập trình
    "game"  = Game
    "notes" = Ghi chép

  cover:
    "code"  = Cửa sổ code
    "game"  = Creeper
    "notes" = Tờ ghi chú

  body là HTML do chính bạn biên soạn.
  Không dùng trực tiếp HTML do người lạ gửi vào.
*/

export const POSTS = [
  {
    slug: 'gamebot-cong-dong-game',
    category: 'game',
    label: 'GAME & CỘNG ĐỒNG',
    cover: 'game',

    title: 'GameBot: một cộng đồng game bắt đầu từ đâu?',

    excerpt:
      'Trước những tính năng và giao diện, có một câu hỏi nhỏ hơn: ' +
      'điều gì khiến người chơi muốn quay lại?',

    body: `
      <h2>Bắt đầu từ người chơi</h2>

      <p>
        GameBot là ý tưởng website cộng đồng game của tôi.
        Bản nháp này đặt ra một hướng tiếp cận: trước khi viết
        thêm tính năng, hãy làm rõ nơi này dành cho ai và giúp
        họ điều gì.
      </p>

      <p>
        Một người có thể vào để tìm bạn chơi cùng. Người khác
        muốn hỏi cách xử lý một lỗi, chia sẻ một bản mod hoặc
        kể về thế giới vừa xây. Những nhu cầu ấy có vẻ gần
        nhau, nhưng cần những cách tổ chức khác nhau.
      </p>

      <h2>Một vòng sử dụng thật đơn giản</h2>

      <p>
        Phiên bản đầu có thể bắt đầu bằng một vòng: tìm được
        chủ đề mình quan tâm, đọc một cuộc thảo luận hữu ích,
        rồi dễ dàng tham gia.
      </p>

      <ul>
        <li>
          Chủ đề rõ ràng để người mới biết nên bắt đầu từ đâu.
        </li>
        <li>
          Bài viết dễ đọc và phản hồi dễ theo dõi.
        </li>
        <li>
          Một cách báo cáo nội dung gây rối, cùng nguyên tắc
          ứng xử dễ hiểu.
        </li>
      </ul>

      <blockquote>
        Một cộng đồng cần lý do để quay lại, chứ không chỉ
        một lý do để đăng ký.
      </blockquote>

      <h2>Điều cần thử trước</h2>

      <p>
        Tôi muốn kiểm chứng vòng sử dụng ấy bằng một nhóm nhỏ
        trước khi mở rộng. Khi biết người chơi thực sự gặp
        vướng mắc ở đâu, việc chọn tính năng tiếp theo sẽ có
        cơ sở hơn.
      </p>

      <p>
        Đây là hướng phác thảo cho GameBot, chưa phải mô tả
        một sản phẩm đã hoàn thiện.
      </p>
    `
  },

  {
    slug: 'react-ecommerce-tu-giao-dien-den-he-thong',
    category: 'code',
    label: 'LẬP TRÌNH',
    cover: 'code',

    title: 'Từ một giao diện đến cả cửa hàng.',

    excerpt:
      'Ghi chép cho dự án Ecommerce bằng React: trang bán hàng, ' +
      'khu quản trị và câu hỏi về quyền truy cập.',

    body: `
      <h2>Giao diện chỉ là điểm bắt đầu</h2>

      <p>
        Dự án Ecommerce của tôi có cả phía khách mua hàng và
        khu quản trị. Nhìn ở phía người mua, đó là danh sách
        sản phẩm, giỏ hàng và thanh toán. Nhìn từ phía vận
        hành, đó còn là sản phẩm, đơn hàng, người dùng và
        nội dung cần quản lý.
      </p>

      <p>
        Bản nháp này không cố liệt kê mọi tính năng. Tôi muốn
        dùng nó để làm rõ cách chia trách nhiệm giữa các phần
        của hệ thống.
      </p>

      <h2>Chia route theo nhu cầu</h2>

      <p>
        Trang công khai cần dễ tiếp cận. Trang tài khoản cần
        xác định người dùng. Khu quản trị cần kiểm tra cả
        danh tính lẫn quyền thực hiện từng thao tác.
      </p>

      <p>
        Ở phía React, <code>RequireAuth</code> và
        <code>RequireAdmin</code> có thể giúp điều hướng và
        ẩn giao diện không phù hợp. Nhưng kiểm tra trên trình
        duyệt không đủ để bảo vệ dữ liệu: API vẫn phải xác
        thực và kiểm tra quyền trên máy chủ.
      </p>

      <h2>Đi hết một luồng trước</h2>

      <p>
        Thay vì chỉ hoàn thành nhiều màn hình rời rạc, một
        mục tiêu thử nghiệm có thể là đi hết luồng xem sản
        phẩm → thêm giỏ → tạo đơn → xem đơn trong khu quản trị.
      </p>

      <ul>
        <li>
          Dữ liệu thiếu hoặc không hợp lệ được xử lý thế nào?
        </li>
        <li>
          Người dùng nhìn thấy gì khi mạng lỗi?
        </li>
        <li>
          Nếu bấm gửi hai lần, hệ thống có tạo trùng đơn không?
        </li>
      </ul>

      <blockquote>
        Một luồng chạy trọn vẹn thường cho thấy nhiều vấn đề
        hơn một loạt màn hình đẹp đứng riêng.
      </blockquote>

      <h2>Những phần để làm tiếp</h2>

      <p>
        Phân quyền chi tiết, thanh toán, đánh giá và các công
        cụ quản trị cần được thiết kế theo nhu cầu thực tế.
        Đây là ghi chú định hướng cho dự án, chưa phải tuyên
        bố các chức năng đó đã triển khai xong.
      </p>
    `
  },

  {
    slug: 'y-tuong-chua-thanh-hinh',
    category: 'notes',
    label: 'GHI CHÉP',
    cover: 'notes',

    title: 'Chừa một chỗ cho ý tưởng chưa thành hình.',

    excerpt:
      'Không phải điều gì cũng cần thành một dự án ngay. ' +
      'Đôi khi, một ghi chú đủ rõ là bước đầu tiên.',

    body: `
      <h2>Một câu hỏi cũng đáng được giữ lại</h2>

      <p>
        Học cách tạo AI, xây một cộng đồng game, làm một
        website bán hàng: những hướng quan tâm ấy có thể
        dẫn tới rất nhiều câu hỏi. Blog này có thể là nơi
        giữ lại chúng trước khi có câu trả lời hoàn chỉnh.
      </p>

      <p>
        Bản nháp mở đầu này gợi ý một cách viết đơn giản:
        bắt đầu từ điều đang thắc mắc, ghi lại điều đã thử
        và nói rõ phần mình chưa biết.
      </p>

      <h2>Ghi lại cả phần chưa hiểu</h2>

      <p>
        Một bài ghi chép không cần đóng vai một hướng dẫn
        toàn diện. Nó có thể nhỏ hơn: hôm nay gặp lỗi gì,
        đã kiểm tra điều gì và tại sao cách sửa có vẻ hợp lý.
      </p>

      <ul>
        <li>Câu hỏi ban đầu là gì?</li>
        <li>Thông tin nào đã được kiểm chứng?</li>
        <li>Điều gì vẫn chỉ là phỏng đoán?</li>
        <li>Lần sau quay lại, nên thử bước nào?</li>
      </ul>

      <h2>Để việc học có dấu vết</h2>

      <p>
        Những ghi chú ngắn giúp nhìn lại cách mình suy nghĩ.
        Có bài sẽ trở thành hướng dẫn, có bài chỉ là một mốc
        đánh dấu trong quá trình học.
      </p>

      <blockquote>
        Chưa có đáp án hoàn chỉnh vẫn có thể có một câu hỏi
        đáng giữ lại.
      </blockquote>

      <p>
        Nội dung này là lời mở đầu gợi ý cho góc viết; bạn có
        thể thay bằng câu chuyện và giọng văn của chính mình.
      </p>
    `
  }
];
