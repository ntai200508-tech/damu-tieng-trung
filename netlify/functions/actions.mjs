import { getConnectionString } from "@netlify/database";
import { Pool } from "pg";

// =====================================================================
// damu — lõi API cho bản triển khai Cloudflare (Pages Functions /
// Workers advanced mode). Đây là bản chuyển nguyên logic từ
// server/src/actions.ts của artifact Muse sang Cloudflare D1 (SQLite)
// bằng SQL thuần, giao thức giống hệt client đang dùng:
//   POST /actions  {action, args}  ->  {data: ...}  |  {error: "..."}
// Binding bắt buộc: D1 database gắn với tên "DB". Bảng tự tạo
// (CREATE TABLE IF NOT EXISTS) ở request đầu tiên. Binding tùy chọn:
// "AI" (Workers AI) để dịch nghĩa từ điển Anh -> Việt; không có thì
// nghĩa hiển thị bằng gloss tiếng Anh của từ điển gốc (như bản Muse
// khi inference lỗi).
// =====================================================================

const GOOGLE_CLIENT_ID = "32022309921-a3osqntfl7q1ldss2fr8b91n68aa7u7t.apps.googleusercontent.com";
const PUBLIC_ORIGIN = "https://damu-tieng-trung.netlify.app";

const RADICALS = [{"n": 1, "han": "一", "pinyin": "yī", "viet": "Nhất", "mean": "số một", "strokes": 1, "note": null}, {"n": 2, "han": "丄", "pinyin": "shàng", "viet": "Thượng", "mean": "ở trên", "strokes": 2, "note": null}, {"n": 3, "han": "示", "pinyin": "shì", "viet": "Thị", "mean": "thần, hiện ra", "strokes": 5, "note": null}, {"n": 4, "han": "三", "pinyin": "sān", "viet": "Tam", "mean": "số ba", "strokes": 3, "note": null}, {"n": 5, "han": "王", "pinyin": "wáng", "viet": "Vương", "mean": "vua", "strokes": 4, "note": null}, {"n": 6, "han": "玉", "pinyin": "yù", "viet": "Ngọc", "mean": "ngọc", "strokes": 5, "note": null}, {"n": 7, "han": "玨", "pinyin": "jué", "viet": "Quyết", "mean": "hai viên ngọc", "strokes": 9, "note": null}, {"n": 8, "han": "气", "pinyin": "qì", "viet": "Khí", "mean": "hơi, khí", "strokes": 4, "note": null}, {"n": 9, "han": "士", "pinyin": "shì", "viet": "Sĩ", "mean": "kẻ sĩ, người có học", "strokes": 3, "note": null}, {"n": 10, "han": "丨", "pinyin": "gǔn", "viet": "Cổn", "mean": "nét sổ", "strokes": 1, "note": null}, {"n": 11, "han": "屮", "pinyin": "chè", "viet": "Triệt", "mean": "cây non mới mọc", "strokes": 3, "note": null}, {"n": 12, "han": "艸", "pinyin": "cǎo", "viet": "Thảo", "mean": "cỏ", "strokes": 6, "note": null}, {"n": 13, "han": "蓐", "pinyin": "rù", "viet": "Nhục", "mean": "nệm rơm, chiếu", "strokes": 17, "note": null}, {"n": 14, "han": "茻", "pinyin": "mǎng", "viet": "Mãng", "mean": "cỏ rậm, bụi cỏ", "strokes": 12, "note": null}, {"n": 15, "han": "小", "pinyin": "xiǎo", "viet": "Tiểu", "mean": "nhỏ", "strokes": 3, "note": null}, {"n": 16, "han": "八", "pinyin": "bā", "viet": "Bát", "mean": "số tám", "strokes": 2, "note": null}, {"n": 17, "han": "釆", "pinyin": "biàn", "viet": "Biện", "mean": "phân biệt", "strokes": 7, "note": null}, {"n": 18, "han": "半", "pinyin": "bàn", "viet": "Bán", "mean": "một nửa", "strokes": 5, "note": null}, {"n": 19, "han": "牛", "pinyin": "niú", "viet": "Ngưu", "mean": "con trâu, bò", "strokes": 4, "note": null}, {"n": 20, "han": "犛", "pinyin": "máo", "viet": "Mao", "mean": "bò lông dài (bò Tây Tạng)", "strokes": 18, "note": null}, {"n": 21, "han": "告", "pinyin": "gào", "viet": "Cáo", "mean": "bảo, báo cho biết", "strokes": 7, "note": null}, {"n": 22, "han": "口", "pinyin": "kǒu", "viet": "Khẩu", "mean": "cái miệng", "strokes": 3, "note": null}, {"n": 23, "han": "凵", "pinyin": "kǎn", "viet": "Khảm", "mean": "cái miệng há, vật đựng", "strokes": 2, "note": null}, {"n": 24, "han": "吅", "pinyin": "xuān", "viet": "Huyên", "mean": "la hét, ồn ào", "strokes": 6, "note": null}, {"n": 25, "han": "哭", "pinyin": "kū", "viet": "Khốc", "mean": "khóc", "strokes": 10, "note": null}, {"n": 26, "han": "走", "pinyin": "zǒu", "viet": "Tẩu", "mean": "chạy, đi", "strokes": 7, "note": null}, {"n": 27, "han": "止", "pinyin": "zhǐ", "viet": "Chỉ", "mean": "dừng lại, bàn chân", "strokes": 4, "note": null}, {"n": 28, "han": "癶", "pinyin": "bō", "viet": "Bát", "mean": "dáng đi, bước chân", "strokes": 5, "note": null}, {"n": 29, "han": "步", "pinyin": "bù", "viet": "Bộ", "mean": "bước đi", "strokes": 7, "note": null}, {"n": 30, "han": "此", "pinyin": "cǐ", "viet": "Thử", "mean": "này, đây", "strokes": 6, "note": null}, {"n": 31, "han": "正", "pinyin": "zhèng", "viet": "Chính", "mean": "ngay thẳng, đúng", "strokes": 5, "note": null}, {"n": 32, "han": "是", "pinyin": "shì", "viet": "Thị", "mean": "đúng, là", "strokes": 9, "note": null}, {"n": 33, "han": "辵", "pinyin": "chuò", "viet": "Xước", "mean": "đi, bước", "strokes": 7, "note": null}, {"n": 34, "han": "彳", "pinyin": "chì", "viet": "Xích", "mean": "bước chân trái", "strokes": 3, "note": null}, {"n": 35, "han": "廴", "pinyin": "yǐn", "viet": "Dẫn", "mean": "bước dài, đi xa", "strokes": 3, "note": null}, {"n": 36, "han": "㢟", "pinyin": "chǎn", "viet": "Siển", "mean": "đi chậm, đi lại", "strokes": 8, "note": "Âm đọc chǎn theo shuowen.cn và blog Sina."}, {"n": 37, "han": "行", "pinyin": "xíng", "viet": "Hành", "mean": "đi, đường", "strokes": 6, "note": null}, {"n": 38, "han": "齒", "pinyin": "chǐ", "viet": "Xỉ", "mean": "răng", "strokes": 15, "note": null}, {"n": 39, "han": "牙", "pinyin": "yá", "viet": "Nha", "mean": "răng nanh", "strokes": 4, "note": null}, {"n": 40, "han": "足", "pinyin": "zú", "viet": "Túc", "mean": "bàn chân", "strokes": 7, "note": null}, {"n": 41, "han": "疋", "pinyin": "shū", "viet": "Sơ", "mean": "bàn chân; tấm vải", "strokes": 5, "note": null}, {"n": 42, "han": "品", "pinyin": "pǐn", "viet": "Phẩm", "mean": "phẩm vật, phẩm cấp", "strokes": 9, "note": null}, {"n": 43, "han": "龠", "pinyin": "yuè", "viet": "Dược", "mean": "ống sáo, ống thổi", "strokes": 17, "note": null}, {"n": 44, "han": "冊", "pinyin": "cè", "viet": "Sách", "mean": "sách, quyển", "strokes": 5, "note": null}, {"n": 45, "han": "㗊", "pinyin": "léi", "viet": "Lôi", "mean": "tiếng ồn ào", "strokes": 12, "note": null}, {"n": 46, "han": "舌", "pinyin": "shé", "viet": "Thiệt", "mean": "lưỡi", "strokes": 6, "note": null}, {"n": 47, "han": "干", "pinyin": "gān", "viet": "Can", "mean": "cái khiên; can dự", "strokes": 3, "note": null}, {"n": 48, "han": "𧮫", "pinyin": "jué", "viet": "Quyết", "mean": "tiếng nói", "strokes": null, "note": "Âm đọc jué theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 49, "han": "只", "pinyin": "zhǐ", "viet": "Chỉ", "mean": "chỉ, duy", "strokes": 5, "note": null}, {"n": 50, "han": "㕯", "pinyin": "nè", "viet": "Nột", "mean": "nói lắp, nói chậm", "strokes": null, "note": "Chưa chắc số nét."}, {"n": 51, "han": "句", "pinyin": "jù", "viet": "Cú", "mean": "câu", "strokes": 5, "note": null}, {"n": 52, "han": "𠃚", "pinyin": "jiū", "viet": "Cưu", "mean": "vướng mắc, rối", "strokes": 3, "note": "Bảng đánh số Wikipedia ghi 𠃚; bảng tóm tắt theo quyển ghi dạng 丩."}, {"n": 53, "han": "古", "pinyin": "gǔ", "viet": "Cổ", "mean": "xưa, cổ", "strokes": 5, "note": null}, {"n": 54, "han": "十", "pinyin": "shí", "viet": "Thập", "mean": "số mười", "strokes": 2, "note": null}, {"n": 55, "han": "卅", "pinyin": "sà", "viet": "Táp", "mean": "ba mươi", "strokes": 4, "note": null}, {"n": 56, "han": "言", "pinyin": "yán", "viet": "Ngôn", "mean": "lời nói", "strokes": 7, "note": null}, {"n": 57, "han": "誩", "pinyin": "jìng", "viet": "Kính", "mean": "tranh cãi, kiện tụng", "strokes": 14, "note": null}, {"n": 58, "han": "音", "pinyin": "yīn", "viet": "Âm", "mean": "âm thanh", "strokes": 9, "note": null}, {"n": 59, "han": "䇂", "pinyin": "qiān", "viet": "Thiên", "mean": "nói nhiều", "strokes": 4, "note": null}, {"n": 60, "han": "丵", "pinyin": "zhuó", "viet": "Trạc", "mean": "cỏ rậm; tụ họp", "strokes": 12, "note": null}, {"n": 61, "han": "菐", "pinyin": "pú", "viet": "Bộc", "mean": "cỏ rậm", "strokes": 14, "note": null}, {"n": 62, "han": "𠬞", "pinyin": "gǒng", "viet": "Củng", "mean": "chắp tay", "strokes": null, "note": "shuowen.cn ghi dạng 廾; chưa chắc số nét."}, {"n": 63, "han": "𠬜", "pinyin": "pān", "viet": "Phan", "mean": "nâng, đỡ", "strokes": null, "note": "Âm đọc pān chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 64, "han": "共", "pinyin": "gòng", "viet": "Cộng", "mean": "cùng nhau", "strokes": 6, "note": null}, {"n": 65, "han": "異", "pinyin": "yì", "viet": "Dị", "mean": "khác nhau", "strokes": 11, "note": null}, {"n": 66, "han": "舁", "pinyin": "yú", "viet": "Dư", "mean": "nâng lên, khiêng", "strokes": 8, "note": null}, {"n": 67, "han": "𦥑", "pinyin": "jū", "viet": "Củ", "mean": "hai tay nâng", "strokes": 6, "note": "Âm đọc jū theo shuowen.cn và blog Sina."}, {"n": 68, "han": "䢅", "pinyin": "chén", "viet": "Thần", "mean": "sáng sớm", "strokes": null, "note": "Âm đọc chén theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 69, "han": "爨", "pinyin": "cuàn", "viet": "Thoán", "mean": "nấu ăn, bếp", "strokes": 30, "note": null}, {"n": 70, "han": "革", "pinyin": "gé", "viet": "Cách", "mean": "da thuộc", "strokes": 9, "note": null}, {"n": 71, "han": "鬲", "pinyin": "lì", "viet": "Lịch", "mean": "nồi ba chân", "strokes": 10, "note": "Làm bộ thủ đọc lì, không phải gé."}, {"n": 72, "han": "䰜", "pinyin": "lì", "viet": "Lịch", "mean": "nồi nấu", "strokes": null, "note": "Âm đọc lì theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 73, "han": "爪", "pinyin": "zhǎo", "viet": "Trảo", "mean": "móng vuốt", "strokes": 4, "note": null}, {"n": 74, "han": "丮", "pinyin": "jǐ", "viet": "Kịch", "mean": "nắm, cầm", "strokes": 4, "note": null}, {"n": 75, "han": "鬥", "pinyin": "dòu", "viet": "Đấu", "mean": "đánh nhau, tranh đấu", "strokes": 10, "note": null}, {"n": 76, "han": "又", "pinyin": "yòu", "viet": "Hựu", "mean": "lại, tay phải", "strokes": 2, "note": null}, {"n": 77, "han": "𠂇", "pinyin": "zuǒ", "viet": "Tả", "mean": "tay trái", "strokes": 5, "note": null}, {"n": 78, "han": "史", "pinyin": "shǐ", "viet": "Sử", "mean": "sử sách, quan sử", "strokes": 5, "note": null}, {"n": 79, "han": "支", "pinyin": "zhī", "viet": "Chi", "mean": "cành, chi", "strokes": 4, "note": null}, {"n": 80, "han": "𦘒", "pinyin": "niè", "viet": "Niết", "mean": "cầm, nắm chặt", "strokes": null, "note": "Âm đọc niè theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 81, "han": "聿", "pinyin": "yù", "viet": "Duật", "mean": "cây bút", "strokes": 6, "note": null}, {"n": 82, "han": "畫", "pinyin": "huà", "viet": "Họa", "mean": "vẽ, tranh", "strokes": 12, "note": null}, {"n": 83, "han": "隶", "pinyin": "lì", "viet": "Lệ", "mean": "đầy tớ, lệ thuộc", "strokes": 8, "note": null}, {"n": 84, "han": "臤", "pinyin": "qiān", "viet": "Khiên", "mean": "chắc chắn, khéo", "strokes": 8, "note": null}, {"n": 85, "han": "臣", "pinyin": "chén", "viet": "Thần", "mean": "bầy tôi", "strokes": 6, "note": null}, {"n": 86, "han": "殳", "pinyin": "shū", "viet": "Thù", "mean": "cái giáo, binh khí", "strokes": 4, "note": null}, {"n": 87, "han": "殺", "pinyin": "shā", "viet": "Sát", "mean": "giết", "strokes": 11, "note": null}, {"n": 88, "han": "𠘧", "pinyin": "shū", "viet": "Thư", "mean": "cầm, nắm", "strokes": null, "note": "Âm đọc shū theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 89, "han": "寸", "pinyin": "cùn", "viet": "Thốn", "mean": "tấc, gang tay", "strokes": 3, "note": null}, {"n": 90, "han": "皮", "pinyin": "pí", "viet": "Bì", "mean": "da", "strokes": 5, "note": null}, {"n": 91, "han": "㼱", "pinyin": "ruǎn", "viet": "Nhuyễn", "mean": "đồ gốm mềm", "strokes": null, "note": "Âm đọc ruǎn theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 92, "han": "攴", "pinyin": "pū", "viet": "Phốc", "mean": "đánh, gõ", "strokes": 4, "note": null}, {"n": 93, "han": "教", "pinyin": "jiào", "viet": "Giáo", "mean": "dạy bảo", "strokes": 11, "note": null}, {"n": 94, "han": "卜", "pinyin": "bǔ", "viet": "Bốc", "mean": "bói toán", "strokes": 2, "note": null}, {"n": 95, "han": "用", "pinyin": "yòng", "viet": "Dụng", "mean": "dùng", "strokes": 5, "note": null}, {"n": 96, "han": "爻", "pinyin": "yáo", "viet": "Hào", "mean": "hào quẻ", "strokes": 4, "note": null}, {"n": 97, "han": "㸚", "pinyin": "lǐ", "viet": "Lễ", "mean": "đi, bước", "strokes": null, "note": "Âm đọc lǐ theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 98, "han": "𡕥", "pinyin": "xuè", "viet": "Huyết", "mean": "máu", "strokes": 6, "note": "Âm đọc xuè theo shuowen.cn và blog Sina."}, {"n": 99, "han": "目", "pinyin": "mù", "viet": "Mục", "mean": "con mắt", "strokes": 5, "note": null}, {"n": 100, "han": "䀠", "pinyin": "jù", "viet": "Cự", "mean": "nhìn, ngó", "strokes": null, "note": "Chưa chắc số nét."}, {"n": 101, "han": "眉", "pinyin": "méi", "viet": "Mi", "mean": "lông mày", "strokes": 9, "note": null}, {"n": 102, "han": "盾", "pinyin": "dùn", "viet": "Thuẫn", "mean": "cái khiên", "strokes": 9, "note": null}, {"n": 103, "han": "自", "pinyin": "zì", "viet": "Tự", "mean": "tự mình, mũi", "strokes": 6, "note": null}, {"n": 104, "han": "𪞶", "pinyin": "zì", "viet": "Tự", "mean": "mũi", "strokes": null, "note": "shuowen.cn ghi dạng 白 (zì); chưa chắc số nét."}, {"n": 105, "han": "鼻", "pinyin": "bí", "viet": "Tị", "mean": "cái mũi", "strokes": 14, "note": null}, {"n": 106, "han": "皕", "pinyin": "bì", "viet": "Bật", "mean": "hai trăm", "strokes": 12, "note": null}, {"n": 107, "han": "習", "pinyin": "xí", "viet": "Tập", "mean": "học tập, luyện tập", "strokes": 11, "note": null}, {"n": 108, "han": "羽", "pinyin": "yǔ", "viet": "Vũ", "mean": "lông vũ", "strokes": 6, "note": null}, {"n": 109, "han": "隹", "pinyin": "zhuī", "viet": "Chuy", "mean": "chim", "strokes": 8, "note": null}, {"n": 110, "han": "奞", "pinyin": "xùn", "viet": "Tốn", "mean": "chim bay", "strokes": 12, "note": "Âm đọc còn tranh cãi: xùn hay suī."}, {"n": 111, "han": "雈", "pinyin": "guān", "viet": "Quan", "mean": "chim cú", "strokes": 16, "note": null}, {"n": 112, "han": "𦫳", "pinyin": "guǎ", "viet": "Quả", "mean": "chim sẻ", "strokes": null, "note": "Cũng đọc guǎi; shuowen.cn ghi dạng 𠁥 (guǎ); chưa chắc số nét."}, {"n": 113, "han": "𥄕", "pinyin": "mò", "viet": "Mạch", "mean": "chim", "strokes": null, "note": "shuowen.cn ghi mò, blog Sina ghi miè — lấy mò; chưa chắc số nét."}, {"n": 114, "han": "羊", "pinyin": "yáng", "viet": "Dương", "mean": "con dê, cừu", "strokes": 6, "note": null}, {"n": 115, "han": "羴", "pinyin": "shān", "viet": "San", "mean": "mùi hôi của dê", "strokes": 18, "note": null}, {"n": 116, "han": "瞿", "pinyin": "qú", "viet": "Cù", "mean": "chim ưng; nhìn", "strokes": 18, "note": null}, {"n": 117, "han": "雔", "pinyin": "chóu", "viet": "Trù", "mean": "chim đôi, chim cặp", "strokes": 14, "note": null}, {"n": 118, "han": "雥", "pinyin": "zá", "viet": "Tạp", "mean": "chim tụ họp", "strokes": 16, "note": null}, {"n": 119, "han": "鳥", "pinyin": "niǎo", "viet": "Điểu", "mean": "con chim", "strokes": 11, "note": null}, {"n": 120, "han": "烏", "pinyin": "wū", "viet": "Ô", "mean": "con quạ", "strokes": 10, "note": null}, {"n": 121, "han": "𠦒", "pinyin": "bān", "viet": "Ban", "mean": "chim", "strokes": null, "note": "Âm đọc bān chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 122, "han": "冓", "pinyin": "gòu", "viet": "Cấu", "mean": "gặp gỡ, giao nhau", "strokes": 10, "note": null}, {"n": 123, "han": "幺", "pinyin": "yāo", "viet": "Yêu", "mean": "nhỏ, bé", "strokes": 3, "note": null}, {"n": 124, "han": "𢆶", "pinyin": "yōu", "viet": "U", "mean": "sợi tơ nhỏ", "strokes": null, "note": "Âm đọc yōu chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 125, "han": "叀", "pinyin": "zhuān", "viet": "Chuyên", "mean": "chuyên nhất", "strokes": 8, "note": null}, {"n": 126, "han": "玄", "pinyin": "xuán", "viet": "Huyền", "mean": "đen huyền, sâu xa", "strokes": 5, "note": null}, {"n": 127, "han": "予", "pinyin": "yǔ", "viet": "Dư", "mean": "cho, ta", "strokes": 4, "note": null}, {"n": 128, "han": "放", "pinyin": "fàng", "viet": "Phóng", "mean": "thả ra, phóng", "strokes": 8, "note": null}, {"n": 129, "han": "𠬪", "pinyin": "biào", "viet": "Biểu", "mean": "dây, thừng", "strokes": null, "note": "Âm đọc biào chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 130, "han": "𣦼", "pinyin": "cán", "viet": "Tàn", "mean": "dây thừng", "strokes": null, "note": "Âm đọc cán chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 131, "han": "歺", "pinyin": "è", "viet": "Ngạc", "mean": "xương, xác chết", "strokes": 7, "note": null}, {"n": 132, "han": "死", "pinyin": "sǐ", "viet": "Tử", "mean": "chết", "strokes": 6, "note": null}, {"n": 133, "han": "冎", "pinyin": "guǎ", "viet": "Quả", "mean": "xương", "strokes": 6, "note": null}, {"n": 134, "han": "骨", "pinyin": "gǔ", "viet": "Cốt", "mean": "xương", "strokes": 9, "note": null}, {"n": 135, "han": "肉", "pinyin": "ròu", "viet": "Nhục", "mean": "thịt", "strokes": 6, "note": null}, {"n": 136, "han": "筋", "pinyin": "jīn", "viet": "Cân", "mean": "gân", "strokes": 12, "note": null}, {"n": 137, "han": "刀", "pinyin": "dāo", "viet": "Đao", "mean": "con dao", "strokes": 2, "note": null}, {"n": 138, "han": "刃", "pinyin": "rèn", "viet": "Nhẫn", "mean": "lưỡi dao", "strokes": 5, "note": null}, {"n": 139, "han": "㓞", "pinyin": "qià", "viet": "Kháp", "mean": "khắc, cắt", "strokes": 6, "note": null}, {"n": 140, "han": "丯", "pinyin": "jiè", "viet": "Giới", "mean": "cái chày", "strokes": 4, "note": null}, {"n": 141, "han": "耒", "pinyin": "lěi", "viet": "Lỗi", "mean": "cái cày", "strokes": 6, "note": null}, {"n": 142, "han": "角", "pinyin": "jiǎo", "viet": "Giác", "mean": "sừng", "strokes": 7, "note": null}, {"n": 143, "han": "竹", "pinyin": "zhú", "viet": "Trúc", "mean": "cây tre", "strokes": 6, "note": null}, {"n": 144, "han": "箕", "pinyin": "jī", "viet": "Ki", "mean": "cái nia, cái sàng", "strokes": 14, "note": null}, {"n": 145, "han": "丌", "pinyin": "jī", "viet": "Ki", "mean": "cái giá, cái kệ", "strokes": 3, "note": "Thuyết văn ghi 'đọc như Cơ' (jī); cũng đọc qí."}, {"n": 146, "han": "左", "pinyin": "zuǒ", "viet": "Tả", "mean": "bên trái", "strokes": 5, "note": null}, {"n": 147, "han": "工", "pinyin": "gōng", "viet": "Công", "mean": "thợ, công việc", "strokes": 3, "note": null}, {"n": 148, "han": "㠭", "pinyin": "zhǎn", "viet": "Triển", "mean": "trương ra", "strokes": 15, "note": null}, {"n": 149, "han": "巫", "pinyin": "wū", "viet": "Vu", "mean": "thầy cúng, phù thủy", "strokes": 7, "note": null}, {"n": 150, "han": "甘", "pinyin": "gān", "viet": "Cam", "mean": "ngọt", "strokes": 5, "note": null}, {"n": 151, "han": "曰", "pinyin": "yuē", "viet": "Viết", "mean": "nói, rằng", "strokes": 4, "note": "Bảng đánh số Wikipedia ghi 151 là 旨 và 152 là 曰; thứ tự chuẩn (bảng tóm tắt theo quyển của Wikipedia, shuowen.cn, blog Sina) là 151 曰, 152 乃, 158 旨."}, {"n": 152, "han": "乃", "pinyin": "nǎi", "viet": "Nãi", "mean": "là, chính là", "strokes": 2, "note": null}, {"n": 153, "han": "丂", "pinyin": "kǎo", "viet": "Khảo", "mean": "thở, hơi thở", "strokes": 2, "note": null}, {"n": 154, "han": "可", "pinyin": "kě", "viet": "Khả", "mean": "có thể", "strokes": 5, "note": null}, {"n": 155, "han": "兮", "pinyin": "xī", "viet": "Hề", "mean": "thán từ (ơi, à)", "strokes": 4, "note": null}, {"n": 156, "han": "号", "pinyin": "hào", "viet": "Hiệu", "mean": "hiệu lệnh, gọi", "strokes": 5, "note": null}, {"n": 157, "han": "亏", "pinyin": "yú", "viet": "Vu", "mean": "thiếu, hụt", "strokes": 3, "note": "Thuyết văn ghi 'ư dã' (yú); cách đọc hiện đại thường là kuī."}, {"n": 158, "han": "旨", "pinyin": "zhǐ", "viet": "Chỉ", "mean": "ý chỉ, ngon", "strokes": 6, "note": null}, {"n": 159, "han": "喜", "pinyin": "xǐ", "viet": "Hỉ", "mean": "vui mừng", "strokes": 12, "note": null}, {"n": 160, "han": "壴", "pinyin": "zhù", "viet": "Chú", "mean": "trống", "strokes": 9, "note": null}, {"n": 161, "han": "鼓", "pinyin": "gǔ", "viet": "Cổ", "mean": "cái trống", "strokes": 13, "note": null}, {"n": 162, "han": "豈", "pinyin": "qǐ", "viet": "Khởi", "mean": "há, lẽ nào", "strokes": 10, "note": null}, {"n": 163, "han": "豆", "pinyin": "dòu", "viet": "Đậu", "mean": "đậu; đồ đựng", "strokes": 7, "note": null}, {"n": 164, "han": "豊", "pinyin": "lǐ", "viet": "Lễ", "mean": "lễ vật, đầy đủ", "strokes": 13, "note": null}, {"n": 165, "han": "豐", "pinyin": "fēng", "viet": "Phong", "mean": "đầy đủ, phong phú", "strokes": 18, "note": null}, {"n": 166, "han": "䖒", "pinyin": "xī", "viet": "Hi", "mean": "con hổ", "strokes": null, "note": "Chưa chắc số nét."}, {"n": 167, "han": "虍", "pinyin": "hū", "viet": "Hô", "mean": "vằn hổ", "strokes": 6, "note": null}, {"n": 168, "han": "虎", "pinyin": "hǔ", "viet": "Hổ", "mean": "con hổ", "strokes": 8, "note": null}, {"n": 169, "han": "虤", "pinyin": "yán", "viet": "Nghiêm", "mean": "con hổ", "strokes": 11, "note": null}, {"n": 170, "han": "皿", "pinyin": "mǐn", "viet": "Mẫn", "mean": "cái bát, đồ đựng", "strokes": 5, "note": null}, {"n": 171, "han": "𠙴", "pinyin": "qū", "viet": "Khư", "mean": "đi, rời", "strokes": null, "note": "Âm đọc qū chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 172, "han": "去", "pinyin": "qù", "viet": "Khứ", "mean": "đi, rời khỏi", "strokes": 5, "note": null}, {"n": 173, "han": "血", "pinyin": "xuè", "viet": "Huyết", "mean": "máu", "strokes": 6, "note": null}, {"n": 174, "han": "丶", "pinyin": "zhǔ", "viet": "Chủ", "mean": "chấm, điểm", "strokes": 1, "note": null}, {"n": 175, "han": "丹", "pinyin": "dān", "viet": "Đan", "mean": "đỏ son", "strokes": 4, "note": null}, {"n": 176, "han": "青", "pinyin": "qīng", "viet": "Thanh", "mean": "xanh", "strokes": 8, "note": null}, {"n": 177, "han": "井", "pinyin": "jǐng", "viet": "Tỉnh", "mean": "cái giếng", "strokes": 4, "note": null}, {"n": 178, "han": "皀", "pinyin": "jí", "viet": "Cấp", "mean": "cốc, đồ đựng thức ăn", "strokes": 8, "note": "Thuyết văn ghi 'đọc như cấp' (jí); blog Sina ghi bī."}, {"n": 179, "han": "鬯", "pinyin": "chàng", "viet": "Sướng", "mean": "rượu thơm cúng tế", "strokes": 10, "note": null}, {"n": 180, "han": "食", "pinyin": "shí", "viet": "Thực", "mean": "ăn, thức ăn", "strokes": 9, "note": null}, {"n": 181, "han": "亼", "pinyin": "jí", "viet": "Tập", "mean": "tụ họp", "strokes": 3, "note": null}, {"n": 182, "han": "會", "pinyin": "huì", "viet": "Hội", "mean": "họp, gặp gỡ", "strokes": 13, "note": null}, {"n": 183, "han": "倉", "pinyin": "cāng", "viet": "Thương", "mean": "kho thóc", "strokes": 10, "note": null}, {"n": 184, "han": "入", "pinyin": "rù", "viet": "Nhập", "mean": "vào", "strokes": 2, "note": null}, {"n": 185, "han": "缶", "pinyin": "fǒu", "viet": "Phẫu", "mean": "bình sành, vò", "strokes": 6, "note": null}, {"n": 186, "han": "矢", "pinyin": "shǐ", "viet": "Thỉ", "mean": "mũi tên", "strokes": 5, "note": null}, {"n": 187, "han": "高", "pinyin": "gāo", "viet": "Cao", "mean": "cao", "strokes": 10, "note": null}, {"n": 188, "han": "冂", "pinyin": "jiōng", "viet": "Quynh", "mean": "vùng biên, bao quanh", "strokes": 2, "note": null}, {"n": 189, "han": "𩫖", "pinyin": null, "viet": null, "mean": "nhà cao, lầu cao", "strokes": 17, "note": "Chưa tra được âm đọc và tên Hán-Việt; nghĩa 'nhà cao' theo Wiktionary (thành phần của 郭, 'tall building')."}, {"n": 190, "han": "京", "pinyin": "jīng", "viet": "Kinh", "mean": "kinh đô", "strokes": 8, "note": null}, {"n": 191, "han": "亯", "pinyin": "xiǎng", "viet": "Hưởng", "mean": "hưởng, cúng tế", "strokes": 8, "note": null}, {"n": 192, "han": "㫗", "pinyin": "hòu", "viet": "Hậu", "mean": "dày, hậu", "strokes": 9, "note": null}, {"n": 193, "han": "畗", "pinyin": "dá", "viet": "Đạt", "mean": "đầy, sung túc", "strokes": 11, "note": null}, {"n": 194, "han": "㐭", "pinyin": "lǐn", "viet": "Lẫm", "mean": "kho thóc", "strokes": 9, "note": null}, {"n": 195, "han": "嗇", "pinyin": "sè", "viet": "Sắc", "mean": "keo kiệt, dè sẻn", "strokes": 13, "note": null}, {"n": 196, "han": "來", "pinyin": "lái", "viet": "Lai", "mean": "đến, tới", "strokes": 8, "note": null}, {"n": 197, "han": "麥", "pinyin": "mài", "viet": "Mạch", "mean": "lúa mạch", "strokes": 11, "note": null}, {"n": 198, "han": "夊", "pinyin": "suī", "viet": "Tuy", "mean": "đi chậm", "strokes": 3, "note": null}, {"n": 199, "han": "舛", "pinyin": "chuǎn", "viet": "Xuyển", "mean": "trái ngược, lộn xộn", "strokes": 6, "note": null}, {"n": 200, "han": "舜", "pinyin": "shùn", "viet": "Thuấn", "mean": "vua Thuấn", "strokes": 12, "note": null}, {"n": 201, "han": "韋", "pinyin": "wéi", "viet": "Vi", "mean": "da thuộc", "strokes": 9, "note": null}, {"n": 202, "han": "弟", "pinyin": "dì", "viet": "Đệ", "mean": "em trai", "strokes": 7, "note": null}, {"n": 203, "han": "夂", "pinyin": "zhǐ", "viet": "Chỉ", "mean": "đi, đến", "strokes": 3, "note": null}, {"n": 204, "han": "久", "pinyin": "jiǔ", "viet": "Cửu", "mean": "lâu dài", "strokes": 3, "note": null}, {"n": 205, "han": "桀", "pinyin": "jié", "viet": "Kiệt", "mean": "kiệt, bạo ngược", "strokes": 10, "note": null}, {"n": 206, "han": "木", "pinyin": "mù", "viet": "Mộc", "mean": "cây, gỗ", "strokes": 4, "note": null}, {"n": 207, "han": "東", "pinyin": "dōng", "viet": "Đông", "mean": "phía đông", "strokes": 8, "note": null}, {"n": 208, "han": "林", "pinyin": "lín", "viet": "Lâm", "mean": "rừng", "strokes": 8, "note": null}, {"n": 209, "han": "才", "pinyin": "cái", "viet": "Tài", "mean": "tài năng; mới", "strokes": 3, "note": null}, {"n": 210, "han": "叒", "pinyin": "ruò", "viet": "Nhược", "mean": "cây dâu (hai cây)", "strokes": 6, "note": null}, {"n": 211, "han": "之", "pinyin": "zhī", "viet": "Chi", "mean": "đi; của", "strokes": 3, "note": null}, {"n": 212, "han": "帀", "pinyin": "zā", "viet": "Táp", "mean": "quanh, vòng", "strokes": 5, "note": null}, {"n": 213, "han": "出", "pinyin": "chū", "viet": "Xuất", "mean": "ra, xuất", "strokes": 5, "note": null}, {"n": 214, "han": "𣎵", "pinyin": "bèi", "viet": "Bối", "mean": "cây mọc", "strokes": null, "note": "Âm đọc bèi theo shuowen.cn và blog Sina; chưa chắc số nét."}, {"n": 215, "han": "生", "pinyin": "shēng", "viet": "Sinh", "mean": "sinh ra, sống", "strokes": 5, "note": null}, {"n": 216, "han": "乇", "pinyin": "tuō", "viet": "Thác", "mean": "cỏ; nhờ", "strokes": 3, "note": null}, {"n": 217, "han": "𠂹", "pinyin": "chuí", "viet": "Thùy", "mean": "hoa rủ xuống", "strokes": 10, "note": "Dạng cổ của 垂 (chuí), theo Wiktionary."}, {"n": 218, "han": "𠌶", "pinyin": "huā", "viet": "Hoa", "mean": "hoa", "strokes": 10, "note": "Dạng cổ của 花/華; Thuyết văn tách nhầm với 華."}, {"n": 219, "han": "華", "pinyin": "huá", "viet": "Hoa", "mean": "hoa; rực rỡ", "strokes": 10, "note": null}, {"n": 220, "han": "𥝌", "pinyin": "xī", "viet": "Hề", "mean": "cây cong, cây còi", "strokes": null, "note": "Âm đọc xī suy từ phản thiết Cổ Hề thiết (古兮切) trong mục 季 của Wiktionary; nghĩa 'cây cong' (bent, stunted tree); chưa chắc số nét."}, {"n": 221, "han": "稽", "pinyin": "jī", "viet": "Kê", "mean": "khảo sát, tra xét", "strokes": 15, "note": null}, {"n": 222, "han": "巢", "pinyin": "cháo", "viet": "Sào", "mean": "tổ chim", "strokes": 11, "note": null}, {"n": 223, "han": "桼", "pinyin": "qī", "viet": "Tất", "mean": "cây sơn", "strokes": 12, "note": null}, {"n": 224, "han": "束", "pinyin": "shù", "viet": "Thúc", "mean": "bó, buộc", "strokes": 7, "note": null}, {"n": 225, "han": "㯻", "pinyin": "náng", "viet": "Nang", "mean": "cái túi, bao", "strokes": null, "note": "Dạng cổ của 囊 (náng), theo Wiktionary; chưa chắc số nét."}, {"n": 226, "han": "囗", "pinyin": "wéi", "viet": "Vi", "mean": "vây quanh, bao vây", "strokes": 3, "note": null}, {"n": 227, "han": "員", "pinyin": "yuán", "viet": "Viên", "mean": "viên chức; tròn", "strokes": 10, "note": null}, {"n": 228, "han": "貝", "pinyin": "bèi", "viet": "Bối", "mean": "vỏ sò, tiền", "strokes": 7, "note": null}, {"n": 229, "han": "邑", "pinyin": "yì", "viet": "Ấp", "mean": "thành ấp, làng", "strokes": 7, "note": null}, {"n": 230, "han": "𨛜", "pinyin": "xiàng", "viet": "Hạng", "mean": "ngõ, hẻm", "strokes": 14, "note": "Biến thể của 巷 (xiàng), theo Wiktionary."}, {"n": 231, "han": "日", "pinyin": "rì", "viet": "Nhật", "mean": "mặt trời, ngày", "strokes": 4, "note": null}, {"n": 232, "han": "旦", "pinyin": "dàn", "viet": "Đán", "mean": "buổi sáng", "strokes": 5, "note": null}, {"n": 233, "han": "倝", "pinyin": "gàn", "viet": "Cán", "mean": "sáng sớm", "strokes": 10, "note": null}, {"n": 234, "han": "㫃", "pinyin": "yǎn", "viet": "Yển", "mean": "cờ bay", "strokes": 8, "note": null}, {"n": 235, "han": "冥", "pinyin": "míng", "viet": "Minh", "mean": "tối tăm, u ám", "strokes": 10, "note": null}, {"n": 236, "han": "晶", "pinyin": "jīng", "viet": "Tinh", "mean": "trong suốt, sáng", "strokes": 12, "note": null}, {"n": 237, "han": "月", "pinyin": "yuè", "viet": "Nguyệt", "mean": "mặt trăng, tháng", "strokes": 4, "note": null}, {"n": 238, "han": "有", "pinyin": "yǒu", "viet": "Hữu", "mean": "có", "strokes": 6, "note": null}, {"n": 239, "han": "朙", "pinyin": "míng", "viet": "Minh", "mean": "sáng", "strokes": 10, "note": null}, {"n": 240, "han": "囧", "pinyin": "jiǒng", "viet": "Quýnh", "mean": "sáng sủa", "strokes": 7, "note": null}, {"n": 241, "han": "夕", "pinyin": "xī", "viet": "Tịch", "mean": "buổi chiều, hoàng hôn", "strokes": 3, "note": null}, {"n": 242, "han": "多", "pinyin": "duō", "viet": "Đa", "mean": "nhiều", "strokes": 6, "note": null}, {"n": 243, "han": "毌", "pinyin": "guàn", "viet": "Quán", "mean": "xâu chuỗi", "strokes": 9, "note": null}, {"n": 244, "han": "𢎘", "pinyin": "hàn", "viet": "Hãn", "mean": "nụ hoa", "strokes": 2, "note": "Nghĩa 'nụ hoa' theo Wiktionary (flower bud)."}, {"n": 245, "han": "𣐺", "pinyin": null, "viet": null, "mean": "hoa, quả treo trên cây", "strokes": 10, "note": "Chưa tra được âm đọc và tên Hán-Việt; nghĩa theo Wiktionary tiếng Nhật (hoa/quả treo trên cây); có thể đọc chuí (như 垂) nhưng chưa kiểm chứng."}, {"n": 246, "han": "𠧪", "pinyin": "yǒu", "viet": "Dữu", "mean": "bình rượu cổ", "strokes": 9, "note": "Dạng cổ của 卣 (yǒu), bình rượu cổ; Wiktionary tiếng Anh ghi tiáo (theo phản thiết Đồ Liêu thiết)."}, {"n": 247, "han": "齊", "pinyin": "qí", "viet": "Tề", "mean": "đều, ngay ngắn", "strokes": 14, "note": null}, {"n": 248, "han": "朿", "pinyin": "cì", "viet": "Thứ", "mean": "gai, đâm", "strokes": 6, "note": null}, {"n": 249, "han": "片", "pinyin": "piàn", "viet": "Phiến", "mean": "mảnh, tấm", "strokes": 4, "note": null}, {"n": 250, "han": "鼎", "pinyin": "dǐng", "viet": "Đỉnh", "mean": "cái đỉnh, vạc", "strokes": 12, "note": null}, {"n": 251, "han": "克", "pinyin": "kè", "viet": "Khắc", "mean": "khắc phục, thắng", "strokes": 7, "note": null}, {"n": 252, "han": "彔", "pinyin": "lù", "viet": "Lục", "mean": "khắc, chạm", "strokes": 8, "note": null}, {"n": 253, "han": "禾", "pinyin": "hé", "viet": "Hòa", "mean": "lúa", "strokes": 5, "note": null}, {"n": 254, "han": "秝", "pinyin": "lì", "viet": "Lịch", "mean": "lúa thưa", "strokes": 9, "note": null}, {"n": 255, "han": "黍", "pinyin": "shǔ", "viet": "Thử", "mean": "cây kê, lúa nếp", "strokes": 12, "note": null}, {"n": 256, "han": "香", "pinyin": "xiāng", "viet": "Hương", "mean": "thơm", "strokes": 9, "note": null}, {"n": 257, "han": "米", "pinyin": "mǐ", "viet": "Mễ", "mean": "gạo", "strokes": 6, "note": null}, {"n": 258, "han": "毇", "pinyin": "huǐ", "viet": "Hủy", "mean": "gạo giã nát", "strokes": 10, "note": null}, {"n": 259, "han": "臼", "pinyin": "jiù", "viet": "Cữu", "mean": "cái cối", "strokes": 6, "note": null}, {"n": 260, "han": "凶", "pinyin": "xiōng", "viet": "Hung", "mean": "hung dữ, xấu", "strokes": 4, "note": null}, {"n": 261, "han": "朩", "pinyin": "pìn", "viet": "Phấn", "mean": "cây", "strokes": 4, "note": "shuowen.cn ghi dạng 𣎳 (pìn)."}, {"n": 262, "han": "𣏟", "pinyin": "pài", "viet": "Phái", "mean": "cây gai (ramie)", "strokes": 8, "note": "Nghĩa 'ramie' theo Wiktionary."}, {"n": 263, "han": "麻", "pinyin": "má", "viet": "Ma", "mean": "cây gai, cây đay", "strokes": 11, "note": null}, {"n": 264, "han": "尗", "pinyin": "shū", "viet": "Thục", "mean": "đậu", "strokes": 5, "note": null}, {"n": 265, "han": "耑", "pinyin": "duān", "viet": "Đoan", "mean": "đầu, ngọn", "strokes": 9, "note": null}, {"n": 266, "han": "韭", "pinyin": "jiǔ", "viet": "Cửu", "mean": "cây hẹ", "strokes": 9, "note": null}, {"n": 267, "han": "瓜", "pinyin": "guā", "viet": "Qua", "mean": "quả dưa", "strokes": 5, "note": null}, {"n": 268, "han": "瓠", "pinyin": "hù", "viet": "Hỗ", "mean": "quả bầu", "strokes": 11, "note": null}, {"n": 269, "han": "宀", "pinyin": "mián", "viet": "Miên", "mean": "mái nhà", "strokes": 3, "note": null}, {"n": 270, "han": "宮", "pinyin": "gōng", "viet": "Cung", "mean": "cung điện", "strokes": 9, "note": null}, {"n": 271, "han": "呂", "pinyin": "lǚ", "viet": "Lữ", "mean": "xương sống; âm luật", "strokes": 7, "note": null}, {"n": 272, "han": "穴", "pinyin": "xué", "viet": "Huyệt", "mean": "hang, lỗ", "strokes": 5, "note": null}, {"n": 273, "han": "㝱", "pinyin": "mèng", "viet": "Mộng", "mean": "mơ, giấc mộng", "strokes": 14, "note": null}, {"n": 274, "han": "疒", "pinyin": "nè", "viet": "Nịch", "mean": "bệnh tật", "strokes": 5, "note": null}, {"n": 275, "han": "冖", "pinyin": "mì", "viet": "Mịch", "mean": "che phủ", "strokes": 2, "note": null}, {"n": 276, "han": "𠔼", "pinyin": "mào", "viet": "Mạo", "mean": "che, đậy", "strokes": 4, "note": null}, {"n": 277, "han": "冃", "pinyin": "mào", "viet": "Mạo", "mean": "cái mũ", "strokes": 4, "note": null}, {"n": 278, "han": "㒳", "pinyin": "liǎng", "viet": "Lưỡng", "mean": "hai, cặp", "strokes": 8, "note": null}, {"n": 279, "han": "网", "pinyin": "wǎng", "viet": "Võng", "mean": "cái lưới", "strokes": 6, "note": null}, {"n": 280, "han": "襾", "pinyin": "yà", "viet": "Á", "mean": "che phủ", "strokes": 6, "note": null}, {"n": 281, "han": "巾", "pinyin": "jīn", "viet": "Cân", "mean": "khăn", "strokes": 3, "note": null}, {"n": 282, "han": "巿", "pinyin": "fú", "viet": "Phất", "mean": "chợ", "strokes": 4, "note": null}, {"n": 283, "han": "帛", "pinyin": "bó", "viet": "Bạch", "mean": "vải lụa", "strokes": 8, "note": null}, {"n": 284, "han": "白", "pinyin": "bái", "viet": "Bạch", "mean": "trắng", "strokes": 5, "note": null}, {"n": 285, "han": "㡀", "pinyin": "bì", "viet": "Bệ", "mean": "vải, áo", "strokes": 11, "note": null}, {"n": 286, "han": "黹", "pinyin": "zhǐ", "viet": "Chỉ", "mean": "thêu", "strokes": 12, "note": null}, {"n": 287, "han": "人", "pinyin": "rén", "viet": "Nhân", "mean": "người", "strokes": 2, "note": null}, {"n": 288, "han": "𠤎", "pinyin": "huà", "viet": "Hóa", "mean": "biến hóa", "strokes": 4, "note": "shuowen.cn ghi dạng 七."}, {"n": 289, "han": "匕", "pinyin": "bǐ", "viet": "Chủy", "mean": "cái thìa", "strokes": 2, "note": null}, {"n": 290, "han": "从", "pinyin": "cóng", "viet": "Tòng", "mean": "theo, từ", "strokes": 4, "note": null}, {"n": 291, "han": "比", "pinyin": "bǐ", "viet": "Tỉ", "mean": "so sánh, gần", "strokes": 4, "note": null}, {"n": 292, "han": "北", "pinyin": "běi", "viet": "Bắc", "mean": "phía bắc", "strokes": 5, "note": null}, {"n": 293, "han": "丘", "pinyin": "qiū", "viet": "Khâu", "mean": "gò đất, đồi", "strokes": 5, "note": null}, {"n": 294, "han": "㐺", "pinyin": "zhòng", "viet": "Chúng", "mean": "nhiều người", "strokes": 6, "note": null}, {"n": 295, "han": "𡈼", "pinyin": "tǐng", "viet": "Đĩnh", "mean": "ngay thẳng", "strokes": 5, "note": null}, {"n": 296, "han": "重", "pinyin": "zhòng", "viet": "Trọng", "mean": "nặng, quan trọng", "strokes": 9, "note": null}, {"n": 297, "han": "臥", "pinyin": "wò", "viet": "Ngọa", "mean": "nằm", "strokes": 8, "note": null}, {"n": 298, "han": "身", "pinyin": "shēn", "viet": "Thân", "mean": "thân thể", "strokes": 7, "note": null}, {"n": 299, "han": "㐆", "pinyin": "yǐn", "viet": "Ẩn", "mean": "quay mình", "strokes": 6, "note": null}, {"n": 300, "han": "衣", "pinyin": "yī", "viet": "Y", "mean": "áo quần", "strokes": 6, "note": null}, {"n": 301, "han": "裘", "pinyin": "qiú", "viet": "Cừu", "mean": "áo lông", "strokes": 13, "note": null}, {"n": 302, "han": "老", "pinyin": "lǎo", "viet": "Lão", "mean": "già", "strokes": 6, "note": null}, {"n": 303, "han": "毛", "pinyin": "máo", "viet": "Mao", "mean": "lông", "strokes": 4, "note": null}, {"n": 304, "han": "毳", "pinyin": "cuì", "viet": "Thúy", "mean": "lông tơ", "strokes": 12, "note": null}, {"n": 305, "han": "尸", "pinyin": "shī", "viet": "Thi", "mean": "xác chết; bày ra", "strokes": 3, "note": null}, {"n": 306, "han": "尺", "pinyin": "chǐ", "viet": "Xích", "mean": "thước", "strokes": 4, "note": null}, {"n": 307, "han": "尾", "pinyin": "wěi", "viet": "Vĩ", "mean": "đuôi", "strokes": 7, "note": null}, {"n": 308, "han": "履", "pinyin": "lǚ", "viet": "Lí", "mean": "giày dép", "strokes": 15, "note": null}, {"n": 309, "han": "舟", "pinyin": "zhōu", "viet": "Chu", "mean": "thuyền", "strokes": 6, "note": null}, {"n": 310, "han": "方", "pinyin": "fāng", "viet": "Phương", "mean": "vuông, phương", "strokes": 4, "note": null}, {"n": 311, "han": "儿", "pinyin": "rén", "viet": "Nhân", "mean": "người", "strokes": 2, "note": "Trong Thuyết văn đọc rén."}, {"n": 312, "han": "兄", "pinyin": "xiōng", "viet": "Huynh", "mean": "anh trai", "strokes": 5, "note": null}, {"n": 313, "han": "兂", "pinyin": "zān", "viet": "Trâm", "mean": "cái trâm", "strokes": 7, "note": null}, {"n": 314, "han": "皃", "pinyin": "mào", "viet": "Mạo", "mean": "mặt, vẻ", "strokes": 8, "note": null}, {"n": 315, "han": "𠑹", "pinyin": "gǔ", "viet": "Cố", "mean": "che, đậy", "strokes": 6, "note": "Dạng gốc của 瞽 (gǔ, 'che đậy'), theo Wiktionary."}, {"n": 316, "han": "先", "pinyin": "xiān", "viet": "Tiên", "mean": "trước, đầu tiên", "strokes": 6, "note": null}, {"n": 317, "han": "禿", "pinyin": "tū", "viet": "Ngốc", "mean": "hói đầu", "strokes": 7, "note": null}, {"n": 318, "han": "見", "pinyin": "jiàn", "viet": "Kiến", "mean": "thấy, nhìn", "strokes": 7, "note": null}, {"n": 319, "han": "覞", "pinyin": "yào", "viet": "Diệu", "mean": "nhìn, ngó", "strokes": 12, "note": null}, {"n": 320, "han": "欠", "pinyin": "qiàn", "viet": "Khiếm", "mean": "thiếu, ngáp", "strokes": 4, "note": null}, {"n": 321, "han": "㱃", "pinyin": "yǐn", "viet": "Ẩm", "mean": "uống", "strokes": 12, "note": null}, {"n": 322, "han": "㳄", "pinyin": "xián", "viet": "Hàm", "mean": "nước dãi", "strokes": 8, "note": null}, {"n": 323, "han": "旡", "pinyin": "jì", "viet": "Kí", "mean": "nghẹn, tắc", "strokes": 6, "note": null}, {"n": 324, "han": "頁", "pinyin": "xié", "viet": "Hiệt", "mean": "cái đầu", "strokes": 9, "note": "Làm bộ thủ đọc xié, không phải yè."}, {"n": 325, "han": "𦣻", "pinyin": "shǒu", "viet": "Thủ", "mean": "cái đầu", "strokes": null, "note": "Âm đọc shǒu chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 326, "han": "面", "pinyin": "miàn", "viet": "Diện", "mean": "mặt", "strokes": 9, "note": null}, {"n": 327, "han": "丏", "pinyin": "miǎn", "viet": "Miễn", "mean": "che, giấu", "strokes": 4, "note": null}, {"n": 328, "han": "首", "pinyin": "shǒu", "viet": "Thủ", "mean": "cái đầu", "strokes": 9, "note": null}, {"n": 329, "han": "𥄉", "pinyin": "jiāo", "viet": "Tiêu", "mean": "đầu", "strokes": null, "note": "Âm đọc jiāo chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 330, "han": "須", "pinyin": "xū", "viet": "Tu", "mean": "râu, cần phải", "strokes": 12, "note": null}, {"n": 331, "han": "彡", "pinyin": "shān", "viet": "Sam", "mean": "lông dài, râu", "strokes": 3, "note": null}, {"n": 332, "han": "彣", "pinyin": "wén", "viet": "Văn", "mean": "văn vẻ", "strokes": 7, "note": null}, {"n": 333, "han": "文", "pinyin": "wén", "viet": "Văn", "mean": "văn, chữ", "strokes": 4, "note": null}, {"n": 334, "han": "髟", "pinyin": "biāo", "viet": "Tiêu", "mean": "tóc dài", "strokes": 10, "note": null}, {"n": 335, "han": "后", "pinyin": "hòu", "viet": "Hậu", "mean": "vua, sau", "strokes": 6, "note": null}, {"n": 336, "han": "司", "pinyin": "sī", "viet": "Ti", "mean": "cai quản", "strokes": 5, "note": null}, {"n": 337, "han": "卮", "pinyin": "zhī", "viet": "Chi", "mean": "chén rượu", "strokes": 5, "note": null}, {"n": 338, "han": "卩", "pinyin": "jié", "viet": "Tiết", "mean": "con dấu", "strokes": 2, "note": null}, {"n": 339, "han": "印", "pinyin": "yìn", "viet": "Ấn", "mean": "con dấu", "strokes": 5, "note": null}, {"n": 340, "han": "色", "pinyin": "sè", "viet": "Sắc", "mean": "màu sắc", "strokes": 6, "note": null}, {"n": 341, "han": "𠨍", "pinyin": "qīng", "viet": "Thanh", "mean": "màu xanh", "strokes": null, "note": "shuowen.cn ghi dạng 卯 (qīng); chưa chắc số nét."}, {"n": 342, "han": "辟", "pinyin": "bì", "viet": "Tịch", "mean": "vua, tránh", "strokes": 13, "note": null}, {"n": 343, "han": "勹", "pinyin": "bāo", "viet": "Bao", "mean": "bao bọc", "strokes": 2, "note": null}, {"n": 344, "han": "包", "pinyin": "bāo", "viet": "Bao", "mean": "bao bọc, gói", "strokes": 5, "note": null}, {"n": 345, "han": "茍", "pinyin": "jì", "viet": "Kí", "mean": "cẩu thả", "strokes": 8, "note": null}, {"n": 346, "han": "鬼", "pinyin": "guǐ", "viet": "Quỷ", "mean": "ma quỷ", "strokes": 9, "note": null}, {"n": 347, "han": "甶", "pinyin": "fú", "viet": "Phất", "mean": "đầu quỷ", "strokes": 6, "note": null}, {"n": 348, "han": "厶", "pinyin": "sī", "viet": "Tư", "mean": "riêng tư", "strokes": 2, "note": null}, {"n": 349, "han": "嵬", "pinyin": "wéi", "viet": "Ngôi", "mean": "núi cao", "strokes": 12, "note": null}, {"n": 350, "han": "山", "pinyin": "shān", "viet": "Sơn", "mean": "núi", "strokes": 3, "note": null}, {"n": 351, "han": "屾", "pinyin": "shēn", "viet": "Thân", "mean": "hai ngọn núi", "strokes": 6, "note": null}, {"n": 352, "han": "屵", "pinyin": "àn", "viet": "Ngạn", "mean": "núi cao", "strokes": 9, "note": null}, {"n": 353, "han": "广", "pinyin": "yǎn", "viet": "Yểm", "mean": "mái nhà, sườn núi", "strokes": 3, "note": null}, {"n": 354, "han": "厂", "pinyin": "hǎn", "viet": "Hãn", "mean": "sườn núi, nhà", "strokes": 2, "note": null}, {"n": 355, "han": "丸", "pinyin": "wán", "viet": "Hoàn", "mean": "viên tròn", "strokes": 3, "note": "shuowen.cn thiếu mục này trong danh sách bộ thủ."}, {"n": 356, "han": "危", "pinyin": "wēi", "viet": "Nguy", "mean": "nguy hiểm", "strokes": 6, "note": null}, {"n": 357, "han": "石", "pinyin": "shí", "viet": "Thạch", "mean": "đá", "strokes": 5, "note": null}, {"n": 358, "han": "長", "pinyin": "cháng", "viet": "Trường", "mean": "dài", "strokes": 8, "note": null}, {"n": 359, "han": "勿", "pinyin": "wù", "viet": "Vật", "mean": "đừng, chớ", "strokes": 4, "note": null}, {"n": 360, "han": "冄", "pinyin": "rǎn", "viet": "Nhiễm", "mean": "yếu ớt", "strokes": 5, "note": null}, {"n": 361, "han": "而", "pinyin": "ér", "viet": "Nhi", "mean": "mà, và", "strokes": 6, "note": null}, {"n": 362, "han": "豕", "pinyin": "shǐ", "viet": "Thỉ", "mean": "con lợn", "strokes": 7, "note": null}, {"n": 363, "han": "㣇", "pinyin": "yì", "viet": "Nghệ", "mean": "thú lông dài, lợn", "strokes": 8, "note": "Đài Loan đọc dì; nghĩa 'thú lông dài, lợn, mèo rừng' theo Wiktionary."}, {"n": 364, "han": "彑", "pinyin": "jì", "viet": "Kí", "mean": "đầu lợn", "strokes": 3, "note": null}, {"n": 365, "han": "豚", "pinyin": "tún", "viet": "Đồn", "mean": "lợn con", "strokes": 11, "note": null}, {"n": 366, "han": "豸", "pinyin": "zhì", "viet": "Trĩ", "mean": "thú dữ", "strokes": 7, "note": null}, {"n": 367, "han": "𤉡", "pinyin": "sì", "viet": "Tị", "mean": "tê giác cái, trâu rừng", "strokes": null, "note": "Biến thể của 兕 (sì), theo Wiktionary; chưa chắc số nét."}, {"n": 368, "han": "易", "pinyin": "yì", "viet": "Dịch", "mean": "thay đổi, dễ", "strokes": 8, "note": null}, {"n": 369, "han": "象", "pinyin": "xiàng", "viet": "Tượng", "mean": "con voi", "strokes": 11, "note": null}, {"n": 370, "han": "馬", "pinyin": "mǎ", "viet": "Mã", "mean": "con ngựa", "strokes": 10, "note": null}, {"n": 371, "han": "𢊁", "pinyin": "zhì", "viet": "Trĩ", "mean": "ngựa", "strokes": null, "note": "Âm đọc zhì chỉ có một nguồn (blog Sina), chưa kiểm chứng thêm; chưa chắc số nét."}, {"n": 372, "han": "鹿", "pinyin": "lù", "viet": "Lộc", "mean": "con hươu", "strokes": 11, "note": null}, {"n": 373, "han": "麤", "pinyin": "cū", "viet": "Thô", "mean": "thô ráp", "strokes": 33, "note": null}, {"n": 374, "han": "㲋", "pinyin": "chuò", "viet": "Xước", "mean": "thú lớn giống thỏ", "strokes": 9, "note": "Nghĩa 'thú lớn giống thỏ, màu xanh' theo Wiktionary."}, {"n": 375, "han": "兔", "pinyin": "tù", "viet": "Thố", "mean": "con thỏ", "strokes": 8, "note": null}, {"n": 376, "han": "萈", "pinyin": "huán", "viet": "Hoàn", "mean": "con dê núi", "strokes": 11, "note": null}, {"n": 377, "han": "犬", "pinyin": "quǎn", "viet": "Khuyển", "mean": "con chó", "strokes": 4, "note": null}, {"n": 378, "han": "㹜", "pinyin": "yín", "viet": "Ngân", "mean": "chó cắn", "strokes": 8, "note": null}, {"n": 379, "han": "鼠", "pinyin": "shǔ", "viet": "Thử", "mean": "con chuột", "strokes": 13, "note": null}, {"n": 380, "han": "能", "pinyin": "néng", "viet": "Năng", "mean": "tài năng; con gấu", "strokes": 10, "note": null}, {"n": 381, "han": "熊", "pinyin": "xióng", "viet": "Hùng", "mean": "con gấu", "strokes": 14, "note": null}, {"n": 382, "han": "火", "pinyin": "huǒ", "viet": "Hỏa", "mean": "lửa", "strokes": 4, "note": null}, {"n": 383, "han": "炎", "pinyin": "yán", "viet": "Viêm", "mean": "bốc cháy", "strokes": 8, "note": null}, {"n": 384, "han": "黑", "pinyin": "hēi", "viet": "Hắc", "mean": "đen", "strokes": 12, "note": null}, {"n": 385, "han": "囪", "pinyin": "cōng", "viet": "Thông", "mean": "ống khói", "strokes": 7, "note": null}, {"n": 386, "han": "焱", "pinyin": "yàn", "viet": "Diệm", "mean": "lửa cháy mạnh", "strokes": 12, "note": null}, {"n": 387, "han": "炙", "pinyin": "zhì", "viet": "Chích", "mean": "nướng", "strokes": 8, "note": null}, {"n": 388, "han": "赤", "pinyin": "chì", "viet": "Xích", "mean": "đỏ", "strokes": 7, "note": null}, {"n": 389, "han": "大", "pinyin": "dà", "viet": "Đại", "mean": "lớn", "strokes": 3, "note": null}, {"n": 390, "han": "亦", "pinyin": "yì", "viet": "Diệc", "mean": "cũng", "strokes": 6, "note": null}, {"n": 391, "han": "夨", "pinyin": "cè", "viet": "Trắc", "mean": "nghiêng", "strokes": 4, "note": null}, {"n": 392, "han": "夭", "pinyin": "yāo", "viet": "Yêu", "mean": "non trẻ, chết yểu", "strokes": 4, "note": null}, {"n": 393, "han": "交", "pinyin": "jiāo", "viet": "Giao", "mean": "giao nhau", "strokes": 6, "note": null}, {"n": 394, "han": "尣", "pinyin": "wāng", "viet": "Uông", "mean": "chân què", "strokes": 5, "note": null}, {"n": 395, "han": "壺", "pinyin": "hú", "viet": "Hồ", "mean": "cái bình, ấm", "strokes": 11, "note": null}, {"n": 396, "han": "壹", "pinyin": "yī", "viet": "Nhất", "mean": "số một", "strokes": 12, "note": null}, {"n": 397, "han": "幸", "pinyin": "xìng", "viet": "Hạnh", "mean": "may mắn", "strokes": 8, "note": null}, {"n": 398, "han": "奢", "pinyin": "shē", "viet": "Xa", "mean": "xa xỉ", "strokes": 12, "note": null}, {"n": 399, "han": "亢", "pinyin": "kàng", "viet": "Kháng", "mean": "cao, kiêu", "strokes": 4, "note": null}, {"n": 400, "han": "夲", "pinyin": "tǎo", "viet": "Thảo", "mean": "đi nhanh", "strokes": 5, "note": null}, {"n": 401, "han": "夰", "pinyin": "gǎo", "viet": "Cảo", "mean": "thả lỏng", "strokes": 5, "note": null}, {"n": 402, "han": "亣", "pinyin": "dà", "viet": "Đại", "mean": "lớn", "strokes": 5, "note": null}, {"n": 403, "han": "夫", "pinyin": "fū", "viet": "Phu", "mean": "người đàn ông", "strokes": 4, "note": null}, {"n": 404, "han": "立", "pinyin": "lì", "viet": "Lập", "mean": "đứng", "strokes": 5, "note": null}, {"n": 405, "han": "竝", "pinyin": "bìng", "viet": "Tịnh", "mean": "cùng nhau, song song", "strokes": 10, "note": null}, {"n": 406, "han": "囟", "pinyin": "xìn", "viet": "Tín", "mean": "thóp đầu trẻ", "strokes": 6, "note": null}, {"n": 407, "han": "思", "pinyin": "sī", "viet": "Tư", "mean": "suy nghĩ", "strokes": 9, "note": null}, {"n": 408, "han": "心", "pinyin": "xīn", "viet": "Tâm", "mean": "trái tim", "strokes": 4, "note": null}, {"n": 409, "han": "惢", "pinyin": "suǒ", "viet": "Tỏa", "mean": "nghi ngờ", "strokes": 12, "note": null}, {"n": 410, "han": "水", "pinyin": "shuǐ", "viet": "Thủy", "mean": "nước", "strokes": 4, "note": null}, {"n": 411, "han": "沝", "pinyin": "zhuǐ", "viet": "Chủy", "mean": "hai dòng nước", "strokes": 8, "note": null}, {"n": 412, "han": "瀕", "pinyin": "bīn", "viet": "Tân", "mean": "bờ nước", "strokes": 19, "note": null}, {"n": 413, "han": "𡿨", "pinyin": "quǎn", "viet": "Khuyển", "mean": "rãnh nhỏ giữa ruộng", "strokes": 1, "note": "Biến thể của 畎 (quǎn, 'rãnh nhỏ giữa ruộng'), theo Wiktionary."}, {"n": 414, "han": "巜", "pinyin": "kuài", "viet": "Khoái", "mean": "dòng nước", "strokes": 2, "note": null}, {"n": 415, "han": "川", "pinyin": "chuān", "viet": "Xuyên", "mean": "sông", "strokes": 3, "note": null}, {"n": 416, "han": "泉", "pinyin": "quán", "viet": "Tuyền", "mean": "suối", "strokes": 9, "note": null}, {"n": 417, "han": "灥", "pinyin": "xún", "viet": "Tuần", "mean": "ba dòng nước", "strokes": 12, "note": null}, {"n": 418, "han": "永", "pinyin": "yǒng", "viet": "Vĩnh", "mean": "lâu dài, dòng nước dài", "strokes": 5, "note": null}, {"n": 419, "han": "𠂢", "pinyin": "pài", "viet": "Phái", "mean": "sông rẽ nhánh", "strokes": 6, "note": "Dạng gốc của 派 (pài, 'nhánh sông'), theo Wiktionary."}, {"n": 420, "han": "谷", "pinyin": "gǔ", "viet": "Cốc", "mean": "thung lũng", "strokes": 7, "note": null}, {"n": 421, "han": "仌", "pinyin": "bīng", "viet": "Băng", "mean": "nước đá", "strokes": 4, "note": null}, {"n": 422, "han": "雨", "pinyin": "yǔ", "viet": "Vũ", "mean": "mưa", "strokes": 8, "note": null}, {"n": 423, "han": "雲", "pinyin": "yún", "viet": "Vân", "mean": "mây", "strokes": 12, "note": null}, {"n": 424, "han": "魚", "pinyin": "yú", "viet": "Ngư", "mean": "con cá", "strokes": 11, "note": null}, {"n": 425, "han": "𩺰", "pinyin": "yú", "viet": "Ngư", "mean": "hai con cá; cá lớn", "strokes": 22, "note": "Thuyết văn giải là 'hai con cá'; cũng đọc wú."}, {"n": 426, "han": "燕", "pinyin": "yàn", "viet": "Yến", "mean": "chim én", "strokes": 16, "note": null}, {"n": 427, "han": "龍", "pinyin": "lóng", "viet": "Long", "mean": "con rồng", "strokes": 16, "note": null}, {"n": 428, "han": "飛", "pinyin": "fēi", "viet": "Phi", "mean": "bay", "strokes": 9, "note": null}, {"n": 429, "han": "非", "pinyin": "fēi", "viet": "Phi", "mean": "không phải, sai", "strokes": 8, "note": null}, {"n": 430, "han": "卂", "pinyin": "xùn", "viet": "Tấn", "mean": "bay nhanh", "strokes": 4, "note": null}, {"n": 431, "han": "𠃉", "pinyin": "yǐ", "viet": "Ất", "mean": "chim én", "strokes": 1, "note": "Biến thể của 鳦 (yǐ, 'chim én'), theo Wiktionary."}, {"n": 432, "han": "不", "pinyin": "bù", "viet": "Bất", "mean": "không", "strokes": 4, "note": null}, {"n": 433, "han": "至", "pinyin": "zhì", "viet": "Chí", "mean": "đến, tới", "strokes": 6, "note": null}, {"n": 434, "han": "西", "pinyin": "xī", "viet": "Tây", "mean": "phía tây", "strokes": 6, "note": null}, {"n": 435, "han": "鹵", "pinyin": "lǔ", "viet": "Lỗ", "mean": "đất mặn", "strokes": 11, "note": null}, {"n": 436, "han": "鹽", "pinyin": "yán", "viet": "Diêm", "mean": "muối", "strokes": 24, "note": null}, {"n": 437, "han": "戶", "pinyin": "hù", "viet": "Hộ", "mean": "cửa nhà", "strokes": 4, "note": null}, {"n": 438, "han": "門", "pinyin": "mén", "viet": "Môn", "mean": "cửa", "strokes": 8, "note": null}, {"n": 439, "han": "耳", "pinyin": "ěr", "viet": "Nhĩ", "mean": "tai", "strokes": 6, "note": null}, {"n": 440, "han": "𦣞", "pinyin": "yí", "viet": "Di", "mean": "cái cằm", "strokes": 7, "note": "Dạng khác 𦣝; dạng gốc của 頤 (yí, 'cằm'), theo Wiktionary."}, {"n": 441, "han": "手", "pinyin": "shǒu", "viet": "Thủ", "mean": "bàn tay", "strokes": 4, "note": null}, {"n": 442, "han": "𠦬", "pinyin": null, "viet": null, "mean": "phần trên của chữ Tích (xương sống)", "strokes": 11, "note": "Chưa tra được âm đọc và tên Hán-Việt; quốc ngữ Wiktionary tiếng Việt ghi 'quai'; là bộ phận trên của chữ 脊 (tích, xương sống)."}, {"n": 443, "han": "女", "pinyin": "nǚ", "viet": "Nữ", "mean": "phụ nữ", "strokes": 3, "note": null}, {"n": 444, "han": "毋", "pinyin": "wú", "viet": "Vô", "mean": "đừng, chớ", "strokes": 4, "note": null}, {"n": 445, "han": "民", "pinyin": "mín", "viet": "Dân", "mean": "dân chúng", "strokes": 5, "note": null}, {"n": 446, "han": "丿", "pinyin": "piě", "viet": "Phiết", "mean": "nét phẩy", "strokes": 1, "note": null}, {"n": 447, "han": "𠂆", "pinyin": "yì", "viet": "Nghệ", "mean": "kéo, lôi", "strokes": 2, "note": "Nghĩa 'kéo, lôi' theo Wiktionary."}, {"n": 448, "han": "乁", "pinyin": "yí", "viet": "Di", "mean": "di chuyển", "strokes": 2, "note": null}, {"n": 449, "han": "氏", "pinyin": "shì", "viet": "Thị", "mean": "họ, dòng họ", "strokes": 4, "note": null}, {"n": 450, "han": "氐", "pinyin": "dī", "viet": "Đê", "mean": "gốc, rễ", "strokes": 5, "note": null}, {"n": 451, "han": "戈", "pinyin": "gē", "viet": "Qua", "mean": "cái giáo", "strokes": 4, "note": null}, {"n": 452, "han": "戉", "pinyin": "yuè", "viet": "Việt", "mean": "cái rìu", "strokes": 5, "note": null}, {"n": 453, "han": "我", "pinyin": "wǒ", "viet": "Ngã", "mean": "ta, tôi", "strokes": 7, "note": null}, {"n": 454, "han": "亅", "pinyin": "jué", "viet": "Quyết", "mean": "nét móc", "strokes": 1, "note": null}, {"n": 455, "han": "珡", "pinyin": "qín", "viet": "Cầm", "mean": "đàn cầm", "strokes": 12, "note": "Dạng khác 琴."}, {"n": 456, "han": "乚", "pinyin": "yǐn", "viet": "Ẩn", "mean": "nét móc", "strokes": 1, "note": "Dạng khác 𠃊."}, {"n": 457, "han": "亡", "pinyin": "wáng", "viet": "Vong", "mean": "mất, chết", "strokes": 3, "note": null}, {"n": 458, "han": "匸", "pinyin": "xì", "viet": "Hệ", "mean": "che giấu", "strokes": 2, "note": null}, {"n": 459, "han": "匚", "pinyin": "fāng", "viet": "Phương", "mean": "đồ đựng", "strokes": 2, "note": null}, {"n": 460, "han": "曲", "pinyin": "qū", "viet": "Khúc", "mean": "cong, khúc", "strokes": 6, "note": null}, {"n": 461, "han": "甾", "pinyin": "zī", "viet": "Tư", "mean": "đồ đựng", "strokes": 8, "note": null}, {"n": 462, "han": "瓦", "pinyin": "wǎ", "viet": "Ngõa", "mean": "ngói", "strokes": 4, "note": null}, {"n": 463, "han": "弓", "pinyin": "gōng", "viet": "Cung", "mean": "cái cung", "strokes": 3, "note": null}, {"n": 464, "han": "弜", "pinyin": "jiàng", "viet": "Giáng", "mean": "cung mạnh", "strokes": 6, "note": null}, {"n": 465, "han": "弦", "pinyin": "xián", "viet": "Huyền", "mean": "dây cung", "strokes": 8, "note": null}, {"n": 466, "han": "系", "pinyin": "xì", "viet": "Hệ", "mean": "buộc, hệ", "strokes": 7, "note": null}, {"n": 467, "han": "糸", "pinyin": "mì", "viet": "Mịch", "mean": "tơ", "strokes": 6, "note": null}, {"n": 468, "han": "素", "pinyin": "sù", "viet": "Tố", "mean": "trắng tinh, nguyên chất", "strokes": 10, "note": null}, {"n": 469, "han": "絲", "pinyin": "sī", "viet": "Ti", "mean": "tơ", "strokes": 12, "note": null}, {"n": 470, "han": "率", "pinyin": "shuài", "viet": "Suất", "mean": "dẫn đầu, tỉ lệ", "strokes": 11, "note": null}, {"n": 471, "han": "虫", "pinyin": "huǐ", "viet": "Hủy", "mean": "sâu bọ", "strokes": 6, "note": "Thuyết văn ghi 'đọc như hủy' (huǐ); 蟲 mới đọc chóng."}, {"n": 472, "han": "䖵", "pinyin": "kūn", "viet": "Côn", "mean": "sâu bọ", "strokes": 12, "note": null}, {"n": 473, "han": "蟲", "pinyin": "chóng", "viet": "Trùng", "mean": "sâu bọ, côn trùng", "strokes": 18, "note": null}, {"n": 474, "han": "風", "pinyin": "fēng", "viet": "Phong", "mean": "gió", "strokes": 9, "note": null}, {"n": 475, "han": "它", "pinyin": "tā", "viet": "Tha", "mean": "nó, con rắn", "strokes": 5, "note": null}, {"n": 476, "han": "龜", "pinyin": "guī", "viet": "Quy", "mean": "con rùa", "strokes": 16, "note": null}, {"n": 477, "han": "黽", "pinyin": "měng", "viet": "Mãnh", "mean": "con ếch", "strokes": 13, "note": null}, {"n": 478, "han": "卵", "pinyin": "luǎn", "viet": "Noãn", "mean": "trứng", "strokes": 7, "note": null}, {"n": 479, "han": "二", "pinyin": "èr", "viet": "Nhị", "mean": "số hai", "strokes": 2, "note": null}, {"n": 480, "han": "土", "pinyin": "tǔ", "viet": "Thổ", "mean": "đất", "strokes": 3, "note": null}, {"n": 481, "han": "垚", "pinyin": "yáo", "viet": "Nghiêu", "mean": "đất cao", "strokes": 9, "note": null}, {"n": 482, "han": "堇", "pinyin": "jǐn", "viet": "Cẩn", "mean": "cây rau; đất sét", "strokes": 11, "note": null}, {"n": 483, "han": "里", "pinyin": "lǐ", "viet": "Lí", "mean": "làng, dặm", "strokes": 7, "note": null}, {"n": 484, "han": "田", "pinyin": "tián", "viet": "Điền", "mean": "ruộng", "strokes": 5, "note": null}, {"n": 485, "han": "畕", "pinyin": "jiāng", "viet": "Khương", "mean": "ruộng", "strokes": 10, "note": null}, {"n": 486, "han": "黃", "pinyin": "huáng", "viet": "Hoàng", "mean": "màu vàng", "strokes": 11, "note": null}, {"n": 487, "han": "男", "pinyin": "nán", "viet": "Nam", "mean": "đàn ông", "strokes": 7, "note": null}, {"n": 488, "han": "力", "pinyin": "lì", "viet": "Lực", "mean": "sức mạnh", "strokes": 2, "note": null}, {"n": 489, "han": "劦", "pinyin": "xié", "viet": "Hiệp", "mean": "hợp sức", "strokes": 6, "note": null}, {"n": 490, "han": "金", "pinyin": "jīn", "viet": "Kim", "mean": "vàng, kim loại", "strokes": 8, "note": null}, {"n": 491, "han": "幵", "pinyin": "jiān", "viet": "Kiên", "mean": "bằng phẳng", "strokes": 6, "note": null}, {"n": 492, "han": "勺", "pinyin": "sháo", "viet": "Chước", "mean": "cái muỗng", "strokes": 3, "note": null}, {"n": 493, "han": "几", "pinyin": "jī", "viet": "Kỉ", "mean": "cái bàn nhỏ", "strokes": 2, "note": null}, {"n": 494, "han": "且", "pinyin": "qiě", "viet": "Thả", "mean": "vả lại, cái thớt", "strokes": 5, "note": null}, {"n": 495, "han": "斤", "pinyin": "jīn", "viet": "Cân", "mean": "cái rìu; cân", "strokes": 4, "note": null}, {"n": 496, "han": "斗", "pinyin": "dǒu", "viet": "Đẩu", "mean": "cái đấu", "strokes": 4, "note": null}, {"n": 497, "han": "矛", "pinyin": "máo", "viet": "Mâu", "mean": "cái mâu", "strokes": 5, "note": null}, {"n": 498, "han": "車", "pinyin": "chē", "viet": "Xa", "mean": "xe", "strokes": 7, "note": null}, {"n": 499, "han": "𠂤", "pinyin": "duī", "viet": "Đôi", "mean": "chất đống", "strokes": 7, "note": null}, {"n": 500, "han": "𨸏", "pinyin": "fù", "viet": "Phụ", "mean": "gò đất", "strokes": 3, "note": "shuowen.cn ghi dạng 阜 (fù)."}, {"n": 501, "han": "𨺅", "pinyin": null, "viet": null, "mean": "chỗ giữa hai gò đất", "strokes": 10, "note": "Chưa tra được âm đọc và tên Hán-Việt; Thuyết văn bộ số 501, nghĩa 'giữa hai gò đất' (Wiktionary tiếng Trung)."}, {"n": 502, "han": "厽", "pinyin": "lěi", "viet": "Lỗi", "mean": "chất đống", "strokes": 6, "note": null}, {"n": 503, "han": "四", "pinyin": "sì", "viet": "Tứ", "mean": "số bốn", "strokes": 5, "note": null}, {"n": 504, "han": "宁", "pinyin": "zhù", "viet": "Trữ", "mean": "cất chứa", "strokes": 5, "note": null}, {"n": 505, "han": "叕", "pinyin": "zhuó", "viet": "Chuyết", "mean": "đan, bện", "strokes": 8, "note": null}, {"n": 506, "han": "亞", "pinyin": "yà", "viet": "Á", "mean": "thứ hai, á", "strokes": 8, "note": null}, {"n": 507, "han": "五", "pinyin": "wǔ", "viet": "Ngũ", "mean": "số năm", "strokes": 4, "note": null}, {"n": 508, "han": "六", "pinyin": "liù", "viet": "Lục", "mean": "số sáu", "strokes": 4, "note": null}, {"n": 509, "han": "七", "pinyin": "qī", "viet": "Thất", "mean": "số bảy", "strokes": 2, "note": null}, {"n": 510, "han": "九", "pinyin": "jiǔ", "viet": "Cửu", "mean": "số chín", "strokes": 2, "note": null}, {"n": 511, "han": "禸", "pinyin": "róu", "viet": "Nhựu", "mean": "dấu chân thú", "strokes": 5, "note": null}, {"n": 512, "han": "嘼", "pinyin": "chù", "viet": "Súc", "mean": "súc vật", "strokes": 12, "note": null}, {"n": 513, "han": "甲", "pinyin": "jiǎ", "viet": "Giáp", "mean": "giáp (can đầu tiên)", "strokes": 5, "note": null}, {"n": 514, "han": "乙", "pinyin": "yǐ", "viet": "Ất", "mean": "ất (can thứ hai)", "strokes": 2, "note": null}, {"n": 515, "han": "丙", "pinyin": "bǐng", "viet": "Bính", "mean": "bính (can thứ ba)", "strokes": 5, "note": null}, {"n": 516, "han": "丁", "pinyin": "dīng", "viet": "Đinh", "mean": "đinh (can thứ tư)", "strokes": 2, "note": null}, {"n": 517, "han": "戊", "pinyin": "wù", "viet": "Mậu", "mean": "mậu (can thứ năm)", "strokes": 5, "note": null}, {"n": 518, "han": "己", "pinyin": "jǐ", "viet": "Kỷ", "mean": "kỷ (can thứ sáu)", "strokes": 3, "note": null}, {"n": 519, "han": "巴", "pinyin": "bā", "viet": "Ba", "mean": "rắn; mong mỏi", "strokes": 4, "note": null}, {"n": 520, "han": "庚", "pinyin": "gēng", "viet": "Canh", "mean": "canh (can thứ bảy)", "strokes": 8, "note": null}, {"n": 521, "han": "辛", "pinyin": "xīn", "viet": "Tân", "mean": "tân (can thứ tám); cay", "strokes": 7, "note": null}, {"n": 522, "han": "辡", "pinyin": "biàn", "viet": "Biện", "mean": "tranh cãi", "strokes": 12, "note": null}, {"n": 523, "han": "壬", "pinyin": "rén", "viet": "Nhâm", "mean": "nhâm (can thứ chín)", "strokes": 4, "note": null}, {"n": 524, "han": "癸", "pinyin": "guǐ", "viet": "Quý", "mean": "quý (can thứ mười)", "strokes": 9, "note": null}, {"n": 525, "han": "子", "pinyin": "zǐ", "viet": "Tử", "mean": "con, con trai", "strokes": 3, "note": null}, {"n": 526, "han": "了", "pinyin": "liǎo", "viet": "Liễu", "mean": "xong, hết", "strokes": 2, "note": null}, {"n": 527, "han": "孨", "pinyin": "zhuǎn", "viet": "Chuyển", "mean": "sinh đôi ba", "strokes": 10, "note": null}, {"n": 528, "han": "𠫓", "pinyin": "yù", "viet": "Dục", "mean": "sinh đẻ, nuôi dưỡng", "strokes": 3, "note": "Dạng cổ của 育 (yù), theo Wiktionary."}, {"n": 529, "han": "丑", "pinyin": "chǒu", "viet": "Sửu", "mean": "sửu (chi thứ hai)", "strokes": 4, "note": null}, {"n": 530, "han": "寅", "pinyin": "yín", "viet": "Dần", "mean": "dần (chi thứ ba)", "strokes": 11, "note": null}, {"n": 531, "han": "卯", "pinyin": "mǎo", "viet": "Mão", "mean": "mão (chi thứ tư)", "strokes": 5, "note": null}, {"n": 532, "han": "辰", "pinyin": "chén", "viet": "Thần", "mean": "thần (chi thứ năm)", "strokes": 7, "note": null}, {"n": 533, "han": "巳", "pinyin": "sì", "viet": "Tị", "mean": "tị (chi thứ sáu)", "strokes": 3, "note": null}, {"n": 534, "han": "午", "pinyin": "wǔ", "viet": "Ngọ", "mean": "ngọ (chi thứ bảy)", "strokes": 4, "note": null}, {"n": 535, "han": "未", "pinyin": "wèi", "viet": "Mùi", "mean": "mùi (chi thứ tám)", "strokes": 5, "note": null}, {"n": 536, "han": "申", "pinyin": "shēn", "viet": "Thân", "mean": "thân (chi thứ chín)", "strokes": 5, "note": null}, {"n": 537, "han": "酉", "pinyin": "yǒu", "viet": "Dậu", "mean": "dậu (chi thứ mười)", "strokes": 7, "note": null}, {"n": 538, "han": "酋", "pinyin": "qiú", "viet": "Tù", "mean": "thủ lĩnh", "strokes": 9, "note": null}, {"n": 539, "han": "戌", "pinyin": "xū", "viet": "Tuất", "mean": "tuất (chi thứ mười một)", "strokes": 6, "note": null}, {"n": 540, "han": "亥", "pinyin": "hài", "viet": "Hợi", "mean": "hợi (chi thứ mười hai)", "strokes": 6, "note": null}];

const SPECIES = [
  "meo-anh", "meo-ta", "meo-ba-tu", "meo-cam", "corgi", "alaska", "shiba",
  "poodle", "cao", "khi", "rua", "tho", "gau-truc", "hamster", "canh-cut",
  "cu-meo", "koala", "heo", "vit", "nhim", "capybara",
];

const LOGIN_FISH = 3;
const SHARE_FISH = 100;
const SESSION_BASE = 5;

function sessionReward(sessionNumber) {
  const mult = sessionNumber >= 20 ? 5 : sessionNumber >= 10 ? 3 : sessionNumber >= 5 ? 2 : 1;
  const milestone = sessionNumber === 20 ? 100 : sessionNumber === 10 ? 40 : sessionNumber === 5 ? 15 : 0;
  return { reward: SESSION_BASE * mult, milestone };
}

const ITEMS = {
  "ca-kho": { kind: "food", price: 5, hunger: 20, xp: 10, health: 0, cell: 0, name: "Cá khô" },
  "com-ca": { kind: "food", price: 12, hunger: 45, xp: 25, health: 2, cell: 1, name: "Cơm cá nướng" },
  "dai-tiec": { kind: "food", price: 30, hunger: 90, xp: 60, health: 10, cell: 2, name: "Đại tiệc hải sản" },
  "cay-nho": { kind: "decor", price: 20, cell: 3, name: "Chậu cây nhỏ" },
  "chau-hoa": { kind: "decor", price: 25, cell: 4, name: "Chậu hoa hồng" },
  "den-long": { kind: "decor", price: 40, cell: 5, name: "Đèn lồng đỏ" },
  "hang-rao": { kind: "decor", price: 60, cell: 7, name: "Hàng rào gỗ" },
  "cay-lon": { kind: "decor", price: 80, cell: 6, name: "Cây xanh lớn" },
  "ho-nuoc": { kind: "decor", price: 120, cell: 8, name: "Hồ sen nhỏ" },
  "nha-go": { kind: "decor", price: 150, house: true, houseBonus: 1, cell: 9, name: "Nhà gỗ" },
  "nha-xinh": { kind: "decor", price: 300, house: true, houseBonus: 2, cell: 10, name: "Nhà xinh" },
  "lau-dai": { kind: "decor", price: 500, house: true, houseBonus: 4, cell: 11, name: "Lâu đài hồng" },
};

function stageOf(xp) {
  return xp >= 300 ? 3 : xp >= 100 ? 2 : 1;
}

// ---------------------------------------------------------------------
// D1 helpers
// ---------------------------------------------------------------------

const SCHEMA_STATEMENTS = [
  "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, pass_hash TEXT NOT NULL, salt TEXT NOT NULL, google_sub TEXT, password_set INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_unique ON users (google_sub)",
  "CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS pets (user_id INTEGER PRIMARY KEY, species TEXT NOT NULL, name TEXT NOT NULL, xp INTEGER NOT NULL DEFAULT 0, hunger INTEGER NOT NULL DEFAULT 60, health INTEGER NOT NULL DEFAULT 100, last_fed_at INTEGER, last_seen_at INTEGER NOT NULL, created_at INTEGER NOT NULL, layout_x REAL, layout_y REAL, layout_w REAL, layout_z INTEGER)",
  "CREATE TABLE IF NOT EXISTS wallets (user_id INTEGER PRIMARY KEY, fish INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS inventory (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, item_key TEXT NOT NULL, qty INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS garden (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, item_key TEXT NOT NULL, slot INTEGER NOT NULL, x REAL, y REAL, w REAL, z INTEGER)",
  "CREATE TABLE IF NOT EXISTS daily_claims (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS study_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, fish_earned INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS radical_progress (user_id INTEGER NOT NULL, n INTEGER NOT NULL, box INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'new', PRIMARY KEY (user_id, n))",
  "CREATE TABLE IF NOT EXISTS vocab_sets (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT NOT NULL, created_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS vocab_words (id INTEGER PRIMARY KEY AUTOINCREMENT, set_id INTEGER NOT NULL, hanzi TEXT NOT NULL, simplified TEXT NOT NULL DEFAULT '', pinyin TEXT NOT NULL DEFAULT '', meaning TEXT NOT NULL DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS dict_cache (key TEXT PRIMARY KEY, payload TEXT NOT NULL, created_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS user_logos (user_id INTEGER PRIMARY KEY, species TEXT NOT NULL, stage INTEGER NOT NULL DEFAULT 3, bg TEXT NOT NULL DEFAULT '#ffe3d3', name TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS radical_door_state (user_id INTEGER PRIMARY KEY, queue TEXT NOT NULL DEFAULT '[]', updated_at INTEGER NOT NULL)",
];

let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch(SCHEMA_STATEMENTS.map((s) => db.prepare(s)));
  schemaReady = true;
}

async function q1(db, sql, ...params) {
  const row = await db.prepare(sql).bind(...params).first();
  return row ?? null;
}
async function qAll(db, sql, ...params) {
  const res = await db.prepare(sql).bind(...params).all();
  return res.results ?? [];
}
async function run(db, sql, ...params) {
  const res = await db.prepare(sql).bind(...params).run();
  return res.meta ?? {};
}

// ---------------------------------------------------------------------
// Crypto / session helpers (giống bản gốc: PBKDF2-SHA256 100k vòng)
// ---------------------------------------------------------------------

function toHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex) {
  const out = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function randomHex(byteCount) {
  const a = new Uint8Array(byteCount);
  crypto.getRandomValues(a);
  return toHex(a);
}
async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const saltBytes = hexToBytes(saltHex);
  const saltBuf = saltBytes.buffer.slice(saltBytes.byteOffset, saltBytes.byteOffset + saltBytes.byteLength);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBuf, iterations: 100000, hash: "SHA-256" },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}
async function createSession(db, userId) {
  const token = randomHex(32);
  await run(db, "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)", token, userId, Date.now());
  return token;
}
async function requireUser(db, token) {
  const s = await q1(db, "SELECT user_id FROM sessions WHERE token = ?", String(token ?? ""));
  if (!s) throw new Error("Phiên đăng nhập đã hết hạn. Bạn đăng nhập lại nhé.");
  return s.user_id;
}
async function addFish(db, userId, amount) {
  const row = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
  const next = Math.max(0, (row?.fish ?? 0) + amount);
  await run(
    db,
    "INSERT INTO wallets (user_id, fish) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET fish = excluded.fish",
    userId,
    next,
  );
  return next;
}
async function changeInventory(db, userId, itemKey, delta) {
  const row = await q1(db, "SELECT id, qty FROM inventory WHERE user_id = ? AND item_key = ?", userId, itemKey);
  const next = Math.max(0, (row?.qty ?? 0) + delta);
  if (row) {
    await run(db, "UPDATE inventory SET qty = ? WHERE id = ?", next, row.id);
  } else if (next > 0) {
    await run(db, "INSERT INTO inventory (user_id, item_key, qty) VALUES (?, ?, ?)", userId, itemKey, next);
  }
  return next;
}

/** Áp dụng hao hụt theo ngày vắng mặt, giống loadPet bản gốc. */
async function loadPet(db, userId) {
  const pet = await q1(db, "SELECT * FROM pets WHERE user_id = ?", userId);
  if (!pet) return null;
  const now = Date.now();
  const daysAway = Math.floor((now - pet.last_seen_at) / 86400000);
  let hunger = pet.hunger;
  let health = pet.health;
  if (daysAway >= 1) {
    hunger = Math.max(0, hunger - 30 * daysAway);
    health = Math.max(5, health - 8 * daysAway);
  }
  await run(db, "UPDATE pets SET hunger = ?, health = ?, last_seen_at = ? WHERE user_id = ?", hunger, health, now, userId);
  return { ...pet, hunger, health, daysAway };
}
function petView(pet, hasHouse) {
  const mood =
    pet.daysAway >= 2 || pet.health <= 40 ? "yeu" : pet.hunger <= 30 ? "doi" : hasHouse ? "vui" : "thuong";
  return {
    species: pet.species,
    name: pet.name,
    xp: pet.xp,
    stage: stageOf(pet.xp),
    hunger: pet.hunger,
    health: pet.health,
    mood,
    daysAway: pet.daysAway,
  };
}

/** Thưởng cá nhờ nhà đã sở hữu (kho + nhà từng đặt trong vườn cũ):
 *  Nhà gỗ +1, Nhà xinh +2, Lâu đài hồng +4 cho mỗi lần nhận thưởng. */
function houseBonusOf(ownedKeys) {
  let bonus = 0;
  let houseName = null;
  for (const key of ownedKeys) {
    const item = ITEMS[key];
    if (item?.houseBonus && item.houseBonus > bonus) {
      bonus = item.houseBonus;
      houseName = item.name;
    }
  }
  return { bonus, houseName };
}
async function loadHouseBonus(db, userId) {
  const inv = await qAll(db, "SELECT item_key, qty FROM inventory WHERE user_id = ?", userId);
  const gardenRows = await qAll(db, "SELECT item_key FROM garden WHERE user_id = ?", userId);
  const owned = [];
  for (const i of inv) if (i.qty > 0) owned.push(i.item_key);
  for (const g of gardenRows) owned.push(g.item_key);
  return houseBonusOf(owned);
}

// ---------------------------------------------------------------------
// Google sign-in: xác thực ID token qua tokeninfo (giống bản gốc)
// ---------------------------------------------------------------------

async function verifyGoogleIdToken(idToken) {
  let data = null;
  try {
    const res = await fetch("https://oauth2.googleapis.com/tokeninfo", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `id_token=${encodeURIComponent(idToken)}`,
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    data = await res.json();
  } catch {
    return null;
  }
  if (!data) return null;
  const iss = String(data.iss ?? "");
  if (iss !== "accounts.google.com" && iss !== "https://accounts.google.com") return null;
  if (String(data.aud ?? "") !== GOOGLE_CLIENT_ID) return null;
  const exp = Number(data.exp ?? 0);
  if (!Number.isFinite(exp) || exp * 1000 <= Date.now()) return null;
  if (String(data.email_verified ?? "") !== "true") return null;
  const sub = String(data.sub ?? "");
  const email = String(data.email ?? "").toLowerCase();
  if (!sub || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { sub, email };
}

// ---------------------------------------------------------------------
// Từ điển: Taiwan Mandarin API + dịch bằng Workers AI nếu có binding AI
// ---------------------------------------------------------------------

const API_BASE = "https://api.taiwanmandarin.com";
// Cache trong bộ nhớ của instance đang ấm: tra lặp lại gần như tức thì,
// và các lượt dịch/tra cứu giống nhau không gọi mạng lại.
const memCache = new Map();
function memGet(key) {
  const hit = memCache.get(key);
  if (!hit) return undefined;
  if (hit.exp < Date.now()) { memCache.delete(key); return undefined; }
  return hit.val;
}
function memSet(key, val, ttlMs = 10 * 60_000) {
  if (memCache.size > 600) memCache.clear();
  memCache.set(key, { val, exp: Date.now() + ttlMs });
}
async function apiGet(path) {
  const key = `api:${path}`;
  const hit = memGet(key);
  if (hit !== undefined) return hit;
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    memSet(key, data);
    return data;
  } catch {
    return null;
  }
}
function charToEntry(c) {
  return {
    hanzi: String(c.char ?? c.word ?? ""),
    pinyin: String(c.pinyin ?? ""),
    english: String(c.english ?? ""),
    pos: String(c.pos_label ?? ""),
  };
}
const HAS_HAN = /[㐀-鿿]/;
const HAS_VIET = /[àáâãèéêìíòóôõùúăđĩũơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ]/;

// ---------------------------------------------------------------------
// Lớp từ điển TẠI CHỖ (không cần mạng) — sửa gốc lỗi tra rỗng khi nguồn
// dịch ngoài bị chặn/throttle (429): trước đây mọi lượt tra đều phải
// qua Google dịch (đổi giản<->phồn, Việt->Trung, nghĩa Anh->Việt) nên
// Google chặn là lễ phép/nước Mỹ/猫/学习 đều rỗng. Nay:
//  - Đổi giản<->phồn bằng bảng ký tự OpenCC đóng gói (Apache-2.0,
//    github.com/BYVoid/OpenCC STCharacters/TSCharacters).
//  - 925 mục thường gặp (viết tay + từ ví dụ bộ thủ + 540 bộ thủ):
//    kết quả chính hiện tức thì, gợi ý khi gõ chạy tại chỗ, và là
//    đường dự phòng không bao giờ trả rỗng cho từ thường gặp.
// Nguồn ngoài (API Đài Loan + dịch) chỉ còn bổ sung ví dụ/nghĩa cho
// từ lạ và mục phụ ở pha full.
// ---------------------------------------------------------------------
const OPENCC_ST = "㐷傌㐹㑶㐽偑㑇㑳㑈倲㑔㑯㑩儸㓆𠗣㓥劏㓰劃㔉劚㖊噚㖞喎㘎㘚㚯㜄㛀媰㛟𡞵㛠𡢃㛣㜏㛤孋㛿𡠹㟆㠏㟜𡾱㟥嵾㡎幓㤘㥮㤽懤㥪慺㧏掆㧐㩳㧑撝㧟擓㧰擽㨫㩜㭎棡㭏椲㭣𣙎㭤樢㭴樫㱩殰㱮殨㲿瀇㳔濧㳕灡㳠澾㳡濄㳢𣾷㳽瀰㴋潚㶉鸂㶶燶㶽煱㺍獱㻅璯㻏𤫩㻘𤪺䀥䁻䁖瞜䂵碽䃅磾䅉稏䅟穇䅪𥢢䇲筴䉤籔䌶䊷䌷紬䌸縳䌹絅䌺䋙䌻䋚䌼綐䌽綵䌾䋻䌿䋹䍀繿䍁繸䍠䍦䎬䎱䏝膞䑽𦪙䓓薵䓕薳䓖藭䓨罃䗖螮䘛𧝞䘞𧜗䙊𧜵䙌䙡䙓襬䜣訢䜤鿁䜥𧩙䜧䜀䜩讌䝙貙䞌𧵳䞍䝼䞎𧶧䞐賰䟢躎䢀𨊰䢁𨊸䢂𨋢䥺釾䥽鏺䥾䥱䥿𨯅䦀𨦫䦁𨧜䦂䥇䦃鐯䦅鐥䦆钁䦶䦛䦷䦟䩄靦䭪𩞯䯃𩣑䯄騧䯅䯀䲝䱽䲞𩶘䲟鮣䲠鰆䲡鰌䲢鰧䲣䱷䴓鳾䴔鵁䴕鴷䴖鶄䴗鶪䴘鷉䴙鸊䶮龑万萬与與丑醜专專业業丛叢东東丝絲丢丟两兩严嚴丧喪个個丰豐临臨为爲丽麗举舉么麼义義乌烏乐樂乔喬习習乡鄉书書买買乱亂争爭于於亏虧云雲亘亙亚亞产產亩畝亲親亵褻亸嚲亿億仅僅仆僕从從仑侖仓倉仪儀们們价價众衆优優伙夥会會伛傴伞傘伟偉传傳伡俥伣俔伤傷伥倀伦倫伧傖伪僞伫佇体體余餘佣傭佥僉侠俠侣侶侥僥侦偵侧側侨僑侩儈侪儕侬儂侭儘俣俁俦儔俨儼俩倆俪儷俫倈俭儉债債倾傾偬傯偻僂偾僨偿償傤儎傥儻傧儐储儲傩儺儿兒兑兌兖兗党黨兰蘭关關兴興兹茲养養兽獸冁囅内內冈岡册冊写寫军軍农農冯馮冲衝决決况況冻凍净淨凄悽准準凉涼减減凑湊凛凜几幾凤鳳凫鳧凭憑凯凱凶兇击擊凿鑿刍芻划劃刘劉则則刚剛创創删刪别別刬剗刭剄刹剎刽劊刾㓨刿劌剀剴剂劑剐剮剑劍剥剝剧劇劝勸办辦务務劢勱动動励勵劲勁劳勞势勢勋勳勚勩匀勻匦匭匮匱区區医醫华華协協单單卖賣占佔卢盧卤滷卧臥卫衛却卻卺巹厂廠厅廳历歷厉厲压壓厌厭厍厙厐龎厕廁厘釐厢廂厣厴厦廈厨廚厩廄厮廝县縣叁叄参參叆靉叇靆双雙发發变變叙敘叠疊台臺叶葉号號叹嘆叽嘰吁籲吃喫后後吓嚇吕呂吗嗎吨噸听聽启啓吴吳呐吶呒嘸呓囈呕嘔呖嚦呗唄员員呙咼呛嗆呜嗚咏詠咙嚨咛嚀咝噝咤吒咨諮咸鹹响響哑啞哒噠哓嘵哔嗶哕噦哗譁哙噲哜嚌哝噥哟喲唇脣唛嘜唝嗊唠嘮唡啢唢嗩唤喚啧嘖啬嗇啭囀啮齧啯嘓啰囉啴嘽啸嘯喷噴喽嘍喾嚳嗫囁嗳噯嘘噓嘤嚶嘱囑噜嚕嚣囂团團园園囱囪围圍囵圇国國图圖圆圓圣聖圹壙场場坏壞块塊坚堅坛壇坜壢坝壩坞塢坟墳坠墜垄壟垅壠垆壚垒壘垦墾垩堊垫墊垭埡垯墶垱壋垲塏垴堖埘塒埙壎埚堝堑塹堕墮塆壪墙牆壮壯声聲壳殼壶壺壸壼处處备備复復够夠头頭夸誇夹夾夺奪奁奩奂奐奋奮奖獎奥奧妆妝妇婦妈媽妩嫵妪嫗妫嬀姗姍姹奼娄婁娅婭娆嬈娇嬌娈孌娱娛娲媧娴嫺婳嫿婴嬰婵嬋婶嬸媪媼媭嬃嫒嬡嫔嬪嫱嬙嬷嬤孙孫学學孪孿宁寧宝寶实實宠寵审審宪憲宫宮宽寬宾賓寝寢对對寻尋导導寿壽将將尔爾尘塵尝嘗尧堯尴尷尸屍尽盡层層屃屓屉屜届屆属屬屡屢屦屨屿嶼岁歲岂豈岖嶇岗崗岘峴岚嵐岛島岩巖岭嶺岳嶽岽崬岿巋峃嶨峄嶧峡峽峣嶢峤嶠峥崢峦巒峰峯崂嶗崃崍崄嶮崭嶄嵘嶸嵚嶔嵝嶁巅巔巩鞏巯巰币幣帅帥师師帏幃帐帳帘簾帜幟带帶帧幀帮幫帱幬帻幘帼幗幂冪干幹并並广廣庄莊庆慶床牀庐廬庑廡库庫应應庙廟庞龐废廢庼廎廪廩开開异異弃棄弑弒张張弥彌弪弳弯彎弹彈强強归歸当當录錄彟彠彦彥彨彲彻徹征徵径徑徕徠忆憶忏懺忧憂忾愾怀懷态態怂慫怃憮怄慪怅悵怆愴怜憐总總怼懟怿懌恋戀恒恆恳懇恶惡恸慟恹懨恺愷恻惻恼惱恽惲悦悅悫愨悬懸悭慳悮悞悯憫惊驚惧懼惨慘惩懲惫憊惬愜惭慚惮憚惯慣愠慍愤憤愦憒愿願慑懾慭憖懑懣懒懶懔懍戆戇戋戔戏戲戗戧战戰戬戩戯戱户戶扑撲执執扩擴扪捫扫掃扬揚扰擾抚撫抛拋抟摶抠摳抡掄抢搶护護报報担擔拟擬拢攏拣揀拥擁拦攔拧擰拨撥择擇挂掛挚摯挛攣挜掗挝撾挞撻挟挾挠撓挡擋挢撟挣掙挤擠挥揮挦撏捝挩捞撈损損捡撿换換捣搗据據掳擄掴摑掷擲掸撣掺摻掼摜揽攬揾搵揿撳搀攙搁擱搂摟搄揯搅攪携攜摄攝摅攄摆擺摇搖摈擯摊攤撄攖撑撐撵攆撷擷撸擼撺攛擜㩵擞擻攒攢敌敵敚敓敛斂敩斆数數斋齋斓斕斗鬥斩斬断斷无無旧舊时時旷曠旸暘昙曇昵暱昼晝昽曨显顯晋晉晒曬晓曉晔曄晕暈晖暉暂暫暅𣈶暧曖术術朴樸机機杀殺杂雜权權杠槓条條来來杨楊杩榪杰傑极極构構枞樅枢樞枣棗枥櫪枧梘枨棖枪槍枫楓枭梟柜櫃柠檸柽檉栀梔栅柵标標栈棧栉櫛栊櫳栋棟栌櫨栎櫟栏欄树樹栖棲样樣栾欒桠椏桡橈桢楨档檔桤榿桥橋桦樺桧檜桨槳桩樁桪樳梦夢梼檮梾棶梿槤检檢棁梲棂欞椁槨椝槼椟櫝椠槧椢槶椤欏椫樿椭橢椮槮楼樓榄欖榅榲榇櫬榈櫚榉櫸榝樧槚檟槛檻槟檳槠櫧横橫樯檣樱櫻橥櫫橱櫥橹櫓橼櫞檩檁欢歡欤歟欧歐歼殲殁歿殇殤残殘殒殞殓殮殚殫殡殯殴毆毁毀毂轂毕畢毙斃毡氈毵毿毶𣯶氇氌气氣氢氫氩氬氲氳汇匯汉漢汤湯汹洶沄澐沟溝没沒沣灃沤漚沥瀝沦淪沧滄沨渢沩潙沪滬泞濘泪淚泶澩泷瀧泸瀘泺濼泻瀉泼潑泽澤泾涇洁潔洒灑洼窪浃浹浅淺浆漿浇澆浈湞浉溮浊濁测測浍澮济濟浏瀏浐滻浑渾浒滸浓濃浔潯浕濜涂塗涌湧涚涗涛濤涝澇涞淶涟漣涠潿涡渦涢溳涣渙涤滌润潤涧澗涨漲涩澀淀澱渊淵渌淥渍漬渎瀆渐漸渑澠渔漁渖瀋渗滲温溫游遊湾灣湿溼溁濚溃潰溅濺溆漵溇漊滗潷滚滾滞滯滟灩滠灄满滿滢瀅滤濾滥濫滦灤滨濱滩灘滪澦潆瀠潇瀟潋瀲潍濰潜潛潴瀦澛瀂澜瀾濑瀨濒瀕灏灝灭滅灯燈灵靈灶竈灾災灿燦炀煬炉爐炖燉炜煒炝熗点點炼煉炽熾烁爍烂爛烃烴烛燭烟煙烦煩烧燒烨燁烩燴烫燙烬燼热熱焕煥焖燜焘燾煴熅熏燻爱愛爷爺牍牘牦犛牵牽牺犧犊犢状狀犷獷犸獁犹猶狈狽狝獮狞獰独獨狭狹狮獅狯獪狰猙狱獄狲猻猃獫猎獵猕獼猡玀猪豬猫貓猬蝟献獻獭獺玑璣玙璵玚瑒玛瑪玮瑋环環现現玱瑲玺璽珐琺珑瓏珰璫珲琿琎璡琏璉琐瑣琼瓊瑶瑤瑷璦瑸璸璎瓔瓒瓚瓮甕瓯甌电電画畫畅暢畴疇疖癤疗療疟瘧疠癘疡瘍疬癧疭瘲疮瘡疯瘋疱皰疴痾痈癰痉痙痒癢痖瘂痨癆痪瘓痫癇痴癡瘅癉瘆瘮瘗瘞瘘瘻瘪癟瘫癱瘾癮瘿癭癞癩癣癬癫癲皂皁皑皚皱皺皲皸盏盞盐鹽监監盖蓋盗盜盘盤眍瞘眦眥眬矓睁睜睐睞睑瞼瞆瞶瞒瞞瞩矚矫矯矶磯矾礬矿礦砀碭码碼砖磚砗硨砚硯砜碸砺礪砻礱砾礫础礎硁硜硕碩硖硤硗磽硙磑硚礄确確硵磠碍礙碛磧碜磣碱鹼礼禮祃禡祎禕祢禰祯禎祷禱祸禍禀稟禄祿禅禪离離秃禿秆稈种種秘祕积積称稱秽穢秾穠稆穭税稅稣穌稳穩穑穡穞穭穷窮窃竊窍竅窎窵窑窯窜竄窝窩窥窺窦竇窭窶竖豎竞競笃篤笋筍笔筆笕筧笺箋笼籠笾籩筑築筚篳筛篩筜簹筝箏筹籌筼篔签籤筿篠简簡箓籙箦簀箧篋箨籜箩籮箪簞箫簫篑簣篓簍篮籃篯籛篱籬簖籪籁籟籴糴类類籼秈粜糶粝糲粤粵粪糞粮糧粽糉糁糝糇餱糍餈紧緊絷縶緼縕縆緪纟糹纠糾纡紆红紅纣紂纤纖纥紇约約级級纨紈纩纊纪紀纫紉纬緯纭紜纮紘纯純纰紕纱紗纲綱纳納纴紝纵縱纶綸纷紛纸紙纹紋纺紡纻紵纼紖纽紐纾紓线線绀紺绁紲绂紱练練组組绅紳细細织織终終绉縐绊絆绋紼绌絀绍紹绎繹经經绐紿绑綁绒絨结結绔絝绕繞绖絰绗絎绘繪给給绚絢绛絳络絡绝絕绞絞统統绠綆绡綃绢絹绣繡绤綌绥綏绦絛继繼绨綈绩績绪緒绫綾绬緓续續绮綺绯緋绰綽绱鞝绲緄绳繩维維绵綿绶綬绷繃绸綢绹綯绺綹绻綣综綜绽綻绾綰绿綠缀綴缁緇缂緙缃緗缄緘缅緬缆纜缇緹缈緲缉緝缊縕缋繢缌緦缍綞缎緞缏緶缐線缑緱缒縋缓緩缔締缕縷编編缗緡缘緣缙縉缚縛缛縟缜縝缝縫缞縗缟縞缠纏缡縭缢縊缣縑缤繽缥縹缦縵缧縲缨纓缩縮缪繆缫繅缬纈缭繚缮繕缯繒缰繮缱繾缲繰缳繯缴繳缵纘罂罌网網罗羅罚罰罢罷罴羆羁羈羟羥羡羨群羣翘翹翙翽翚翬耢耮耧耬耸聳耻恥聂聶聋聾职職聍聹联聯聩聵聪聰肃肅肠腸肤膚肮骯肴餚肾腎肿腫胀脹胁脅胆膽胜勝胧朧胨腖胪臚胫脛胶膠脉脈脍膾脏髒脐臍脑腦脓膿脔臠脚腳脱脫脶腡脸臉腊臘腌醃腘膕腭齶腻膩腼靦腽膃腾騰膑臏膻羶臜臢舆輿舣艤舰艦舱艙舻艫艰艱艳豔艺藝节節芈羋芗薌芜蕪芦蘆苁蓯苇葦苈藶苋莧苌萇苍蒼苎苧苏蘇苧薴苹蘋范範茎莖茏蘢茑蔦茔塋茕煢茧繭荆荊荐薦荙薘荚莢荛蕘荜蓽荝萴荞蕎荟薈荠薺荡蕩荣榮荤葷荥滎荦犖荧熒荨蕁荩藎荪蓀荫蔭荬蕒荭葒荮葤药藥莅蒞莱萊莲蓮莳蒔莴萵莶薟获獲莸蕕莹瑩莺鶯莼蓴萚蘀萝蘿萤螢营營萦縈萧蕭萨薩葱蔥蒀蒕蒇蕆蒉蕢蒋蔣蒌蔞蒏醟蓝藍蓟薊蓠蘺蓣蕷蓥鎣蓦驀蔂虆蔷薔蔹蘞蔺藺蔼藹蕰薀蕲蘄蕴蘊薮藪藓蘚藴蘊蘖櫱虏虜虑慮虚虛虫蟲虬虯虮蟣虱蝨虽雖虾蝦虿蠆蚀蝕蚁蟻蚂螞蚃蠁蚕蠶蚝蠔蚬蜆蛊蠱蛎蠣蛏蟶蛮蠻蛰蟄蛱蛺蛲蟯蛳螄蛴蠐蜕蛻蜗蝸蜡蠟蝇蠅蝈蟈蝉蟬蝎蠍蝼螻蝾蠑螀螿螨蟎蟏蠨衅釁衔銜补補衬襯衮袞袄襖袅嫋袆褘袜襪袭襲袯襏装裝裆襠裈褌裢褳裣襝裤褲裥襉褛褸褴襤襕襴见見观觀觃覎规規觅覓视視觇覘览覽觉覺觊覬觋覡觌覿觍覥觎覦觏覯觐覲觑覷觞觴触觸觯觶訚誾詟讋誉譽誊謄讠訁计計订訂讣訃认認讥譏讦訐讧訌讨討让讓讪訕讫訖讬託训訓议議讯訊记記讱訒讲講讳諱讴謳讵詎讶訝讷訥许許讹訛论論讻訩讼訟讽諷设設访訪诀訣证證诂詁诃訶评評诅詛识識诇詗诈詐诉訴诊診诋詆诌謅词詞诎詘诏詔诐詖译譯诒詒诓誆诔誄试試诖詿诗詩诘詰诙詼诚誠诛誅诜詵话話诞誕诟詬诠詮诡詭询詢诣詣诤諍该該详詳诧詫诨諢诩詡诪譸诫誡诬誣语語诮誚误誤诰誥诱誘诲誨诳誑说說诵誦诶誒请請诸諸诹諏诺諾读讀诼諑诽誹课課诿諉谀諛谁誰谂諗调調谄諂谅諒谆諄谇誶谈談谉讅谊誼谋謀谌諶谍諜谎謊谏諫谐諧谑謔谒謁谓謂谔諤谕諭谖諼谗讒谘諮谙諳谚諺谛諦谜謎谝諞谞諝谟謨谠讜谡謖谢謝谣謠谤謗谥諡谦謙谧謐谨謹谩謾谪謫谫譾谬謬谭譚谮譖谯譙谰讕谱譜谲譎谳讞谴譴谵譫谶讖豮豶贝貝贞貞负負贠貟贡貢财財责責贤賢败敗账賬货貨质質贩販贪貪贫貧贬貶购購贮貯贯貫贰貳贱賤贲賁贳貰贴貼贵貴贶貺贷貸贸貿费費贺賀贻貽贼賊贽贄贾賈贿賄赀貲赁賃赂賂赃贓资資赅賅赆贐赇賕赈賑赉賚赊賒赋賦赌賭赍齎赎贖赏賞赐賜赑贔赒賙赓賡赔賠赕賧赖賴赗賵赘贅赙賻赚賺赛賽赜賾赝贗赞贊赟贇赠贈赡贍赢贏赣贛赪赬赵趙赶趕趋趨趱趲趸躉跃躍跄蹌跖蹠跞躒践踐跶躂跷蹺跸蹕跹躚跻躋踌躊踪蹤踬躓踯躑蹑躡蹒蹣蹰躕蹿躥躏躪躜躦躯軀輼轀车車轧軋轨軌轩軒轪軑轫軔转轉轭軛轮輪软軟轰轟轱軲轲軻轳轤轴軸轵軹轶軼轷軤轸軫轹轢轺軺轻輕轼軾载載轾輊轿轎辀輈辁輇辂輅较較辄輒辅輔辆輛辇輦辈輩辉輝辊輥辋輞辌輬辍輟辎輜辏輳辐輻辑輯辒轀输輸辔轡辕轅辖轄辗輾辘轆辙轍辚轔辞辭辟闢辩辯辫辮边邊辽遼达達迁遷过過迈邁运運还還这這进進远遠违違连連迟遲迩邇迳逕迹跡适適选選逊遜递遞逦邐逻邏遗遺遥遙邓鄧邝鄺邬鄔邮郵邹鄒邺鄴邻鄰郁鬱郏郟郐鄶郑鄭郓鄆郦酈郧鄖郸鄲酂酇酝醞酦醱酱醬酽釅酾釃酿釀醖醞采採释釋里裏鉴鑑銮鑾錾鏨钅釒钆釓钇釔针針钉釘钊釗钋釙钌釕钍釷钎釺钏釧钐釤钑鈒钒釩钓釣钔鍆钕釹钖鍚钗釵钘鈃钙鈣钚鈈钛鈦钜鉅钝鈍钞鈔钟鍾钠鈉钡鋇钢鋼钣鈑钤鈐钥鑰钦欽钧鈞钨鎢钩鉤钪鈧钫鈁钬鈥钭鈄钮鈕钯鈀钰鈺钱錢钲鉦钳鉗钴鈷钵鉢钶鈳钷鉕钸鈽钹鈸钺鉞钻鑽钼鉬钽鉭钾鉀钿鈿铀鈾铁鐵铂鉑铃鈴铄鑠铅鉛铆鉚铇鉋铈鈰铉鉉铊鉈铋鉍铌鈮铍鈹铎鐸铏鉶铐銬铑銠铒鉺铓鋩铔錏铕銪铖鋮铗鋏铘鋣铙鐃铚銍铛鐺铜銅铝鋁铞銱铟銦铠鎧铡鍘铢銖铣銑铤鋌铥銩铦銛铧鏵铨銓铩鎩铪鉿铫銚铬鉻铭銘铮錚铯銫铰鉸铱銥铲鏟铳銃铴鐋铵銨银銀铷銣铸鑄铹鐒铺鋪铻鋙铼錸铽鋱链鏈铿鏗销銷锁鎖锂鋰锃鋥锄鋤锅鍋锆鋯锇鋨锈鏽锉銼锊鋝锋鋒锌鋅锍鋶锎鐦锏鐧锐銳锑銻锒鋃锓鋟锔鋦锕錒锖錆锗鍺锘鍩错錯锚錨锛錛锜錡锝鍀锞錁锟錕锠錩锡錫锢錮锣鑼锤錘锥錐锦錦锧鑕锨鍁锩錈锪鍃锫錇锬錟锭錠键鍵锯鋸锰錳锱錙锲鍥锳鍈锴鍇锵鏘锶鍶锷鍔锸鍤锹鍬锺鍾锻鍛锼鎪锽鍠锾鍰锿鎄镀鍍镁鎂镂鏤镃鎡镄鐨镅鎇镆鏌镇鎮镈鎛镉鎘镊鑷镋钂镌鐫镍鎳镎鎿镏鎦镐鎬镑鎊镒鎰镓鎵镔鑌镕鎔镖鏢镗鏜镘鏝镙鏍镚鏰镛鏞镜鏡镝鏑镞鏃镟鏇镠鏐镡鐔镢钁镣鐐镤鏷镥鑥镦鐓镧鑭镨鐠镩鑹镪鏹镫鐙镬鑊镭鐳镮鐶镯鐲镰鐮镱鐿镲鑔镳鑣镴鑞镵鑱镶鑲长長门門闩閂闪閃闫閆闬閈闭閉问問闯闖闰閏闱闈闲閒闳閎间間闵閔闶閌闷悶闸閘闹鬧闺閨闻聞闼闥闽閩闾閭闿闓阀閥阁閣阂閡阃閫阄鬮阅閱阆閬阇闍阈閾阉閹阊閶阋鬩阌閿阍閽阎閻阏閼阐闡阑闌阒闃阓闠阔闊阕闋阖闔阗闐阘闒阙闕阚闞阛闤队隊阳陽阴陰阵陣阶階际際陆陸陇隴陈陳陉陘陕陝陦隯陧隉陨隕险險随隨隐隱隶隸隽雋难難雇僱雏雛雠讎雳靂雾霧霁霽霉黴霡霢霭靄靓靚靔靝静靜靥靨鞑韃鞒鞽鞯韉鞲韝韦韋韧韌韨韍韩韓韪韙韫韞韬韜韵韻页頁顶頂顷頃顸頇项項顺順须須顼頊顽頑顾顧顿頓颀頎颁頒颂頌颃頏预預颅顱领領颇頗颈頸颉頡颊頰颋頲颌頜颍潁颎熲颏頦颐頤频頻颒頮颓頹颔頷颕頴颖穎颗顆题題颙顒颚顎颛顓颜顏额額颞顳颟顢颠顛颡顙颢顥颣纇颤顫颥顬颦顰颧顴风風飏颺飐颭飑颮飒颯飓颶飔颸飕颼飖颻飗飀飘飄飙飆飚飈飞飛飨饗餍饜饣飠饤飣饥飢饦飥饧餳饨飩饩餼饪飪饫飫饬飭饭飯饮飲饯餞饰飾饱飽饲飼饳飿饴飴饵餌饶饒饷餉饸餄饹餎饺餃饻餏饼餅饽餑饾餖饿餓馀餘馁餒馂餕馃餜馄餛馅餡馆館馇餷馈饋馉餶馊餿馋饞馌饁馍饃馎餺馏餾馐饈馑饉馒饅馓饊馔饌馕饢马馬驭馭驮馱驯馴驰馳驱驅驲馹驳駁驴驢驵駔驶駛驷駟驸駙驹駒驺騶驻駐驼駝驽駑驾駕驿驛骀駘骁驍骂罵骃駰骄驕骅驊骆駱骇駭骈駢骉驫骊驪骋騁验驗骍騂骎駸骏駿骐騏骑騎骒騍骓騅骔騌骕驌骖驂骗騙骘騭骙騤骚騷骛騖骜驁骝騮骞騫骟騸骠驃骡騾骢驄骣驏骤驟骥驥骦驦骧驤髅髏髋髖髌髕鬓鬢鬶鬹魇魘魉魎鱼魚鱽魛鱾魢鱿魷鲀魨鲁魯鲂魴鲃䰾鲄魺鲅鮁鲆鮃鲇鮎鲈鱸鲉鮋鲊鮓鲋鮒鲌鮊鲍鮑鲎鱟鲏鮍鲐鮐鲑鮭鲒鮚鲓鮳鲔鮪鲕鮞鲖鮦鲗鰂鲘鮜鲙鱠鲚鱭鲛鮫鲜鮮鲝鮺鲞鯗鲟鱘鲠鯁鲡鱺鲢鰱鲣鰹鲤鯉鲥鰣鲦鰷鲧鯀鲨鯊鲩鯇鲪鮶鲫鯽鲬鯒鲭鯖鲮鯪鲯鯕鲰鯫鲱鯡鲲鯤鲳鯧鲴鯝鲵鯢鲶鯰鲷鯛鲸鯨鲹鰺鲺鯴鲻鯔鲼鱝鲽鰈鲾鰏鲿鱨鳀鯷鳁鰮鳂鰃鳃鰓鳄鱷鳅鰍鳆鰒鳇鰉鳈鰁鳉鱂鳊鯿鳋鰠鳌鰲鳍鰭鳎鰨鳏鰥鳐鰩鳑鰟鳒鰜鳓鰳鳔鰾鳕鱈鳖鱉鳗鰻鳘鰵鳙鱅鳚䲁鳛鰼鳜鱖鳝鱔鳞鱗鳟鱒鳠鱯鳡鱤鳢鱧鳣鱣鳤䲘鸟鳥鸠鳩鸡雞鸢鳶鸣鳴鸤鳲鸥鷗鸦鴉鸧鶬鸨鴇鸩鴆鸪鴣鸫鶇鸬鸕鸭鴨鸮鴞鸯鴦鸰鴒鸱鴟鸲鴝鸳鴛鸴鷽鸵鴕鸶鷥鸷鷙鸸鴯鸹鴰鸺鵂鸻鴴鸼鵃鸽鴿鸾鸞鸿鴻鹀鵐鹁鵓鹂鸝鹃鵑鹄鵠鹅鵝鹆鵒鹇鷳鹈鵜鹉鵡鹊鵲鹋鶓鹌鵪鹍鵾鹎鵯鹏鵬鹐鵮鹑鶉鹒鶊鹓鵷鹔鷫鹕鶘鹖鶡鹗鶚鹘鶻鹙鶖鹚鷀鹛鶥鹜鶩鹝鷊鹞鷂鹟鶲鹠鶹鹡鶺鹢鷁鹣鶼鹤鶴鹥鷖鹦鸚鹧鷓鹨鷚鹩鷯鹪鷦鹫鷲鹬鷸鹭鷺鹮䴉鹯鸇鹰鷹鹱鸌鹲鸏鹳鸛鹴鸘鹾鹺麦麥麸麩麹麴麺麪麽麼黄黃黉黌黡黶黩黷黪黲黾黽鼋黿鼌鼂鼍鼉鼹鼴齐齊齑齏齿齒龀齔龁齕龂齗龃齟龄齡龅齙龆齠龇齜龈齦龉齬龊齪龋齲龌齷龙龍龚龔龛龕龟龜鿎䃮鿏䥑鿒鿓鿔鎶𠀾𠁞𠆲儣𠆿𠌥𠇹俓𠉂㒓𠉗𠏢𠋆儭𠚳𠠎𠛅剾𠛆𠞆𠛾𪟖𠡠勑𠮶嗰𠯟哯𠯠噅𠰱㘉𠰷嚧𠱞囃𠲥𡅏𠴛𡃕𠴢𡄔𠵸𡄣𠵾㗲𡋀𡓾𡋗𡑭𡋤壗𡍣𡔖𡒄壈𡝠㜷𡞋㜗𡞱㜢𡠟孎𡥧孻𡭜𡮉𡭬𡮣𡳃𡳳𡳒𦘧𡶴嵼𡸃𡽗𡺃嶈𡺄嶘𢋈㢝𢗓㦛𢘙𢤱𢘝𢣚𢘞𢣭𢙏愻𢙐憹𢙑𢠼𢙒憢𢙓懀𢛯㦎𢠁懎𢢐𤢻𢧐戰𢫊𢷮𢫞𢶫𢫬摋𢬍擫𢬦𢹿𢭏擣𢽾斅𣃁斸𣆐曥𣈣𣋋𣍨𦢈𣍯腪𣍰脥𣎑臗𣏢槫𣐕桱𣐤欍𣑶𣠲𣒌楇𣓿橯𣔌樤𣗊樠𣗋欓𣗙㰙𣘐㯤𣘓𣞻𣘴檭𣘷𣝕𣚚欘𣞎𣠩𣨼殢𣭤𣯴𣯣𣯩𣱝氭𣲗湋𣲘潕𣳆㵗𣶩澅𣶫𣿉𣶭𪷓𣷷𤅶𣸣濆𣺼灙𣺽𤁣𣽷瀃𤆡熓𤆢㷍𤇃爄𤇄熌𤇭爖𤇹熚𤈶熉𤈷㷿𤊀𤒎𤊰𤓩𤋏熡𤎺𤓎𤎻𤑳𤙯𤛮𤝢𤢟𤞃獩𤞤玁𤠋㺏𤦀瓕𤩽瓛𤳄𤳸𤶊癐𤶧𤸫𤻊㿗𤽯㿧𤾀皟𤿲麬𥁢䀉𥅘𥌃𥅴䀹𥅿𥊝𥆧瞤𥇢䁪𥎝䂎𥐟礒𥐯𥖅𥐰𥕥𥐻碙𥞦𥞵𥧂𥨐𥩟竚𥩺𥪂𥫣籅𥬀䉙𥬞籋𥬠篘𥭉𥵊𥮋𥸠𥮜䉲𥮾篸𥱔𥵃𥹥𥼽𥺅䊭𥺇𥽖𦈈𥿊𦈉緷𦈋綇𦈌綀𦈎繟𦈏緍𦈐縺𦈑緸𦈒𦂅𦈓䋿𦈔縎𦈕緰𦈖䌈𦈗𦃄𦈘䌋𦈙䌰𦈚縬𦈛繓𦈜䌖𦈝繏𦈞䌟𦈟䌝𦈠䌥𦈡繻𦍠䍽𦛨朥𦝼膢𦟗𦣎𦨩𦪽𦰏蓧𦰴䕳𦶟爇𦶻𦾟𦻕蘟𧉐𧕟𧉞䗿𧌥𧎈𧏖蠙𧏗蠀𧑏蠾𧒭𧔥𧜭䙱𧝝襰𧝧𧟀𧮪詀𧳕𧳟𧹑䞈𧹒買𧹓𧶔𧹔賬𧹕䝻𧹖賟𧹗贃𧿈𨇁𨀁躘𨀱𨄣𨁴𨅍𨂺𨈊𨄄𨈌𨅛䠱𨅫𨇞𨅬躝𨉗軉𨐅軗𨐆𨊻𨐇𨏠𨐈輄𨐉𨎮𨐊𨏥𨑹䢨𨟳𨣞𨠨𨣧𨡙𨢿𨡺𨣈𨤰𨤻𨰾鎷𨰿釳𨱀𨥛𨱁鈠𨱂鈋𨱃鈲𨱄鈯𨱅鉁𨱆龯𨱇銶𨱈鋉𨱉鍄𨱊𨧱𨱋錂𨱌鏆𨱍鎯𨱎鍮𨱏鎝𨱐𨫒𨱑鐄𨱒鏉𨱓鐎𨱔鐏𨱕𨮂𨱖䥩𨷿䦳𨸀𨳕𨸁𨳑𨸂閍𨸃閐𨸄䦘𨸅𨴗𨸆𨵩𨸇𨵸𨸉𨶀𨸊𨶏𨸋𨶲𨸌𨶮𨸎𨷲𨸘𨽏𨸟䧢𩏼䪏𩏽𩏪𩏾𩎢𩏿䪘𩐀䪗𩓋顂𩖕𩓣𩖖顃𩖗䫴𩙥颰𩙦𩗀𩙧䬞𩙨𩘹𩙩𩘀𩙪颷𩙫颾𩙬𩘺𩙭𩘝𩙮䬘𩙯䬝𩙰𩙈𩟿𩚛𩠀𩚥𩠁𩚵𩠂𩛆𩠃𩛩𩠅𩟐𩠆𩜦𩠇䭀𩠈䭃𩠉𩜇𩠊𩜵𩠋𩝔𩠌餸𩠎𩞄𩠏𩞦𩠠𩠴𩡖𩡣𩧦𩡺𩧨駎𩧩𩤊𩧪䮾𩧫駚𩧬𩢡𩧭䭿𩧮𩢾𩧯驋𩧰䮝𩧱𩥉𩧲駧𩧳𩢸𩧴駩𩧵𩢴𩧶𩣏𩧸𩣫𩧺駶𩧻𩣵𩧼𩣺𩧿䮠𩨀騔𩨁䮞𩨂驄𩨃騝𩨄騪𩨅𩤸𩨆𩤙𩨇䮫𩨈騟𩨉𩤲𩨊騚𩨋𩥄𩨌𩥑𩨍𩥇𩨎龭𩨏䮳𩨐𩧆𩩈䯤𩬣𩭙𩬤𩰀𩭹鬖𩯒𩯳𩰰𩰹𩲒𩳤𩴌𩴵𩽹魥𩽺𩵩𩽻𩵹𩽼鯶𩽽𩶱𩽾鮟𩽿𩶰𩾁鯄𩾂䲖𩾃鮸𩾄𩷰𩾅𩸃𩾆𩸦𩾇鯱𩾈䱙𩾊䱬𩾋䱰𩾌鱇𩾎𩽇𪉂䲰𪉃鳼𪉄𩿪𪉅𪀦𪉆鴲𪉈鴜𪉉𪁈𪉊鷨𪉋𪀾𪉌𪁖𪉍鵚𪉎𪂆𪉏𪃏𪉐𪃍𪉑鷔𪉒𪄕𪉔𪄆𪉕𪇳𪎈䴬𪎉麲𪎊麨𪎋䴴𪎌麳𪑅䵳𪔭𪔵𪚏𪘀𪚐𪘯𪜎𠿕𪞝凙𪟎㔋𪟝勣𪠀𧷎𪠟㓄𪠡𠬙𪠳唓𪠵㖮𪠸嚛𪠺𠽃𪠽噹𪡀嘺𪡃嘪𪡋噞𪡏嗹𪡛㗿𪡞嘳𪡺𡃄𪢌㘓𪢐𡃤𪢒𡂡𪢕嚽𪢖𡅯𪢠囒𪢮圞𪢸墲𪣆埬𪣒堚𪣻塿𪤄𡓁𪤚壣𪥠𧹈𪥫孇𪥰嬣𪥿嬻𪧀孾𪧘寠𪨊㞞𪨗屩𪨧崙𪨩𡸗𪨶輋𪨷巗𪨹𡹬𪩇㟺𪩎巊𪩘巘𪩛𡿖𪩷幝𪩸幩𪪏廬𪪑㢗𪪞廧𪪴𢍰𪪼彃𪫌徿𪫡𢤩𪫷㦞𪫺憸𪬚𢣐𪬯𢤿𪭝𢯷𪭢摐𪭧擟𪭯𢶒𪭵掚𪭾撊𪮃㨻𪮋㩋𪮖撧𪮳𢺳𪮶攋𪯋㪎𪰶曊𪱥膹𪱷梖𪲎櫅𪲔欐𪲛檵𪲮櫠𪳍欇𪳗𣜬𪴙欑𪵑毊𪵣霼𪵱濿𪶄溡𪶒𤄷𪶮𣽏𪷍㵾𪷽灒𪸕熂𪸩煇𪹀𤑹𪹠𤓌𪹳爥𪹹𤒻𪺣𤘀𪺪𤜆𪺭犞𪺷獊𪺸𤠮𪺻㺜𪺽猌𪻐瑽𪻨瓄𪻲瑻𪻺璝𪼋㻶𪼴𤬅𪽈畼𪽝𤳷𪽪痮𪽭𤷃𪽮㿖𪽴𤺔𪽷瘱𪾔盨𪾢睍𪾣眝𪾦矑𪾸矉𪿊𥏝𪿞𥖲𪿫礮𪿵𥗇𫀌𥜰𫀓𥜐𫀨䅐𫀬䅳𫀮𥢷𫁂䆉𫁟竱𫁡鴗𫁱𥶽𫁲䉑𫁳𥯤𫁷䉶𫁺𥴼𫂃簢𫂆簂𫂈䉬𫂖𥴨𫂿𥻦𫃗𩏷𫄙糺𫄚䊺𫄛紟𫄜䋃𫄝𥾯𫄞䋔𫄟絁𫄠絙𫄡絧𫄢絥𫄣繷𫄤繨𫄥纚𫄦𦀖𫄧綖𫄨絺𫄩䋦𫄪𦅇𫄫綟𫄬緤𫄭緮𫄮䋼𫄯𦃩𫄰縍𫄱繬𫄲縸𫄳縰𫄴繂𫄵𦅈𫄶繈𫄷繶𫄸纁𫄹纗𫅅䍤𫅗羵𫅥𦒀𫅭䎙𫅼𦔖𫆏聻𫆝𦟼𫆫𦡝𫇘𦧺𫇛艣𫇪𦱌𫇭蔿𫇴蒭𫇽蕽𫈉蕳𫈎葝𫈟蔯𫈵蕝𫉁薆𫉄藷𫊪䗅𫊮蠦𫊸蟜𫊹𧒯𫊻蟳𫋇蟂𫋌蟘𫋲䙔𫋷襗𫋹襓𫋻襘𫌀襀𫌇襵𫌋𧞫𫌨覼𫌪覛𫌫𧡴𫌬𧢄𫌭覹𫌯䚩𫍐𧭹𫍙訑𫍚訞𫍛訜𫍜詓𫍝諫𫍞𧦝𫍟𧦧𫍠䛄𫍡詑𫍢譊𫍣詷𫍤譑𫍥誂𫍦譨𫍧誺𫍨誫𫍩諣𫍪誋𫍫䛳𫍬誷𫍭𧩕𫍮誳𫍯諴𫍰諰𫍱諯𫍲謏𫍳諥𫍴謱𫍵謸𫍶𧩼𫍷謉𫍸謆𫍹謯𫍺𧫝𫍻譆𫍼𧬤𫍽譞𫍾𧭈𫍿譾𫎆豵𫎌貗𫎦贚𫎧䝭𫎨𧸘𫎩賝𫎪䞋𫎫贉𫎬贑𫎭䞓𫎱䟐𫎳䟆𫎸𧽯𫎺䟃𫏃䠆𫏆蹳𫏋蹻𫏌𨂐𫏐蹔𫏑𨇽𫏕𨆪𫏞𨇰𫏨𨇤𫐄軏𫐅軕𫐆轣𫐇軜𫐈軷𫐉軨𫐊軬𫐋𨎌𫐌軿𫐍𨌈𫐎輢𫐏輖𫐐輗𫐑輨𫐒輷𫐓輮𫐔𨍰𫐕轊𫐖轇𫐗轐𫐘轗𫐙轠𫐷遱𫑘鄟𫑡鄳𫑷醶𫓥釟𫓦釨𫓧鈇𫓨鈛𫓩鏦𫓪鈆𫓫𨥟𫓬鉔𫓭鉠𫓮𨪕𫓯銈𫓰銊𫓱鐈𫓲銁𫓳𨰋𫓴鉾𫓵鋠𫓶鋗𫓷𫒡𫓸錽𫓹錤𫓺鐪𫓻錜𫓼𨨛𫓽錝𫓾錥𫓿𨨢𫔀鍊𫔁鐼𫔂鍉𫔃𨰲𫔄鍒𫔅鎍𫔆䥯𫔇鎞𫔈鎙𫔉𨰃𫔊鏥𫔋䥗𫔌鏾𫔍鐇𫔎鐍𫔏𨬖𫔐𨭸𫔑𨭖𫔒𨮳𫔓𨯟𫔔鑴𫔕𨰥𫔖𨲳𫔭開𫔮閒𫔯閗𫔰閞𫔲𨴹𫔴閵𫔵䦯𫔶闑𫔽𨼳𫕚𩀨𫕥霣𫕨𩅙𫖃靧𫖅䪊𫖇鞾𫖑𩎖𫖒韠𫖓𩏂𫖔韛𫖕韝𫖖𩏠𫖪𩑔𫖫䪴𫖬䪾𫖭𩒎𫖮顗𫖯頫𫖰䫂𫖱䫀𫖲䫟𫖳頵𫖴𩔳𫖵𩓥𫖶顅𫖷𩔑𫖸願𫖹顣𫖺䫶𫗇䫻𫗈𩗓𫗉𩗴𫗊䬓𫗋飋𫗚𩟗𫗞飦𫗟䬧𫗠餦𫗡𩚩𫗢飵𫗣飶𫗤𩛌𫗥餫𫗦餔𫗧餗𫗨𩛡𫗩饠𫗪餧𫗫餬𫗬餪𫗭餵𫗮餭𫗯餱𫗰䭔𫗱䭑𫗳𩝽𫗴饘𫗵饟𫘛馯𫘜馼𫘝駃𫘞駞𫘟駊𫘠駤𫘡駫𫘣駻𫘤騃𫘥騉𫘦騊𫘧騄𫘨騠𫘩騜𫘪騵𫘫騴𫘬騱𫘭騻𫘮䮰𫘯驓𫘰驙𫘱驨𫘽鬠𫙂𩯁𫚈鱮𫚉魟𫚊鰑𫚋鱄𫚌魦𫚍魵𫚎𩶁𫚏䱁𫚐䱀𫚑鮅𫚒鮄𫚓鮤𫚔鮰𫚕鰤𫚖鮆𫚗鮯𫚘𩻮𫚙鯆𫚚鮿𫚛鮵𫚜䲅𫚝𩸄𫚞鯬𫚟𩸡𫚠䱧𫚡鯞𫚢鰋𫚣鯾𫚤鰦𫚥鰕𫚦鰫𫚧鰽𫚨𩻗𫚩𩻬𫚪鱊𫚫鱢𫚬𩼶𫚭鱲𫛚鳽𫛛鳷𫛜鴀𫛝鴅𫛞鴃𫛟鸗𫛠𩿤𫛡鴔𫛢鸋𫛣鴥𫛤鴐𫛥鵊𫛦鴮𫛧𪀖𫛨鵧𫛩鴳𫛪鴽𫛫鶰𫛬䳜𫛭鵟𫛮䳤𫛯鶭𫛰䳢𫛱鵫𫛲鵰𫛳鵩𫛴鷤𫛵鶌𫛶鶒𫛷鶦𫛸鶗𫛹𪃧𫛺䳧𫛻𪃒𫛼䳫𫛽鷅𫛾𪆷𫜀鷐𫜁鷩𫜂𪅂𫜃鷣𫜄鷷𫜅䴋𫜊𪉸𫜑麷𫜒䴱𫜓𪌭𫜔䴽𫜕𪍠𫜙䵴𫜟𪓰𫜨䶕𫜩齧𫜪齩𫜫𫜦𫜬齰𫜭齭𫜮齴𫜯𪙏𫜰齾𫜲龓𫜳䶲𫝈㑮𫝋𠐊𫝦㛝𫝧㜐𫝨媈𫝩嬦𫝪𡟫𫝫婡𫝬嬇𫝭孆𫝮孄𫝵嶹𫞅𦠅𫞗潣𫞚澬𫞛㶆𫞝灍𫞠爧𫞡爃𫞢𤛱𫞣㹽𫞥珼𫞦璾𫞧𤩂𫞨璼𫞩璊𫞷𥢶𫟃絍𫟄綋𫟅綡𫟆緟𫟇𦆲𫟑䖅𫟕䕤𫟞訨𫟟詊𫟠譂𫟡誴𫟢䜖𫟤䡐𫟥䡩𫟦䡵𫟫𨞺𫟬𨟊𫟲釚𫟳釲𫟴鈖𫟵鈗𫟶銏𫟷鉝𫟸鉽𫟹鉷𫟺䤤𫟻銂𫟼鐽𫟽𨧰𫟾𨩰𫟿鎈𫠀䥄𫠁鑉𫠂閝𫠅韚𫠆頍𫠇𩖰𫠈䫾𫠊䮄𫠋騼𫠌𩦠𫠏𩵦𫠐魽𫠑䱸𫠒鱆𫠖𩿅𫠜齯𫢸僤𫧃𣍐𫧮𪋿𫫇噁𫬐㘔𫭟塸𫭢埨𫭼𡑍𫮃墠𫰛娙𫵷㠣𫶇嵽𫷷廞𫸩彄𬀩暐𬀪晛𬂩梜𬃊櫍𬇕澫𬇙浿𬇹漍𬉼熰𬊈燖𬊤燀𬍛瓅𬍡璗𬍤璕𬒈礐𬒗𥗽𬕂篢𬘓紃𬘘紞𬘡絪𬘩綎𬘫綄𬘬綪𬘭綝𬘯綧𬙂縯𬙊纆𬙋纕𬜬蔄𬜯䓣𬞟蘋𬟁虉𬟽蝀𬣙訏𬣞詝𬣡諓𬣳詪𬤇諲𬤊諟𬤝譓𬨂軝𬨎輶𬩽鄩𬪩醲𬬩釴𬬭錀𬬮鋹𬬱釿𬬸鉥𬬹鉮𬬻鑪𬬿鉊𬭁鉧𬭊𨧀𬭎鋐𬭚錞𬭛𨨏𬭤鍭𬭩鎓𬭬鏏𬭭鏚𬭯䥕𬭳𨭎𬭶𨭆𬭸鏻𬭼鐩𬮱闉𬮿隑𬯀隮𬯎隤𬱖頔𬱟頠𬳵駓𬳶駉𬳽駪𬳿駼𬴂騑𬴃騞𬴊驎𬶋鮈𬶍鮀𬶏鮠𬶐鮡𬶟鯻𬶠鰊𬶨鱀𬶭鰶𬶮鱚𬷕鵏𬸘鶠𬸚鸑𬸣鶱𬸦鷟𬸪鷭𬸯鷿𬹼齘𬺈齮𬺓齼𰬸繐𰰨菕𰶎譅𰻝𰻞𰾄鋂𰾭鑀𱊜𪈼";
const OPENCC_TS = "㑯㑔㑳㑇㑶㐹㓨刾㗲𠵾㘚㘎㜄㚯㜏㛣㜢𡞱㠏㟆㠣𫵷㥮㤘㩜㨫㩳㧐㩵擜㺏𤠋䁪𥇢䁻䀥䃮鿎䊷䌶䋙䌺䋚䌻䋹䌿䋻䌾䍦䍠䎱䎬䓣𬜯䙡䙌䜀䜧䝼䞍䡵𫟦䥇䦂䥑鿏䥕𬭯䥱䥾䦛䦶䦟䦷䧢𨸟䮄𫠊䯀䯅䰾鲃䱷䲣䱽䲝䲁鳚䲘鳤䴉鹮丟丢並并乾干亂乱亙亘亞亚佇伫佈布佔占併并來来侖仑侶侣侷局俁俣係系俔伣俠侠俥伡俬私倀伥倆俩倈俫倉仓個个們们倖幸倫伦倲㑈偉伟偑㐽側侧偵侦偽伪傌㐷傑杰傖伧傘伞備备傢家傭佣傯偬傳传傴伛債债傷伤傾倾僂偻僅仅僉佥僑侨僕仆僞伪僤𫢸僥侥僨偾僱雇價价儀仪儁俊儂侬億亿儈侩儉俭儎傤儐傧儔俦儕侪儘尽償偿優优儲储儷俪儸㑩儺傩儻傥儼俨兇凶兌兑兒儿兗兖內内兩两冊册冑胄冪幂凈净凍冻凜凛凱凯別别刪删剄刭則则剋克剎刹剗刬剛刚剝剥剮剐剴剀創创剷铲劃划劄札劇剧劉刘劊刽劌刿劍剑劏㓥劑剂劚㔉勁劲動动務务勛勋勝胜勞劳勢势勣𪟝勩勚勱劢勳勋勵励勸劝勻匀匭匦匯汇匱匮區区協协卹恤卻却卽即厙厍厠厕厤历厭厌厲厉厴厣參参叄叁叢丛吒咤吳吴吶呐呂吕咼呙員员唄呗唸念問问啓启啞哑啟启啢唡喎㖞喚唤喪丧喫吃喬乔單单喲哟嗆呛嗇啬嗊唝嗎吗嗚呜嗩唢嗰𠮶嗶哔嘆叹嘍喽嘓啯嘔呕嘖啧嘗尝嘜唛嘩哗嘮唠嘯啸嘰叽嘵哓嘸呒嘽啴噁恶噓嘘噚㖊噝咝噠哒噥哝噦哕噯嗳噲哙噴喷噸吨噹当嚀咛嚇吓嚌哜嚐尝嚕噜嚙啮嚥咽嚦呖嚧𠰷嚨咙嚮向嚲亸嚳喾嚴严嚶嘤囀啭囁嗫囂嚣囅冁囈呓囉啰囌苏囑嘱囪囱圇囵國国圍围園园圓圆圖图團团垻坝埡垭埨𫭢埰采執执堅坚堊垩堖垴堝埚堯尧報报場场塊块塋茔塏垲塒埘塗涂塚冢塢坞塤埙塵尘塸𫭟塹堑塿𪣻墊垫墜坠墠𫮃墮堕墰坛墳坟墶垯墻墙墾垦壇坛壋垱壎埙壓压壗𡋤壘垒壙圹壚垆壜坛壞坏壟垄壠垅壢坜壩坝壪塆壯壮壺壶壼壸壽寿夠够夢梦夥伙夾夹奐奂奧奥奩奁奪夺奬奖奮奋奼姹妝妆姍姗姦奸娙𫰛娛娱婁娄婦妇婭娅媧娲媯妫媰㛀媼媪媽妈嫋袅嫗妪嫵妩嫺娴嫻娴嫿婳嬀妫嬃媭嬈娆嬋婵嬌娇嬙嫱嬡嫒嬤嬷嬪嫔嬰婴嬸婶孃娘孋㛤孌娈孫孙學学孻𡥧孿孪宮宫寀采寢寝實实寧宁審审寫写寬宽寵宠寶宝將将專专尋寻對对導导尷尴屆届屍尸屓屃屜屉屢屡層层屨屦屬属岡冈峯峰峴岘島岛峽峡崍崃崑昆崗岗崙仑崢峥崬岽嵐岚嵗岁嵽𫶇嵾㟥嶁嵝嶄崭嶇岖嶔嵚嶗崂嶠峤嶢峣嶧峄嶨峃嶮崄嶸嵘嶺岭嶼屿嶽岳巋岿巒峦巔巅巖岩巘𪩘巰巯巹卺帥帅師师帳帐帶带幀帧幃帏幓㡎幗帼幘帻幟帜幣币幫帮幬帱幷并幹干幾几庫库廁厕廂厢廄厩廈厦廎庼廕荫廚厨廝厮廞𫷷廟庙廠厂廡庑廢废廣广廩廪廬庐廳厅弒弑弔吊弳弪張张強强彄𫸩彆别彈弹彌弥彎弯彔录彙汇彠彟彥彦彫雕彲彨彿佛後后徑径從从徠徕復复徵征徹彻恆恒恥耻悅悦悞悮悵怅悶闷悽凄惡恶惱恼惲恽惻恻愛爱愜惬愨悫愴怆愷恺愾忾慄栗態态慍愠慘惨慚惭慟恸慣惯慤悫慪怄慫怂慮虑慳悭慶庆慺㥪慼戚慾欲憂忧憊惫憐怜憑凭憒愦憖慭憚惮憤愤憫悯憮怃憲宪憶忆懇恳應应懌怿懍懔懞蒙懟怼懣懑懤㤽懨恹懲惩懶懒懷怀懸悬懺忏懼惧懾慑戀恋戇戆戔戋戧戗戩戬戰战戱戯戲戏戶户扞捍拋抛拚拼挩捝挱挲挾挟捨舍捫扪捱挨捲卷掃扫掄抡掆㧏掗挜掙挣掛挂採采揀拣揚扬換换揮挥揯搄損损搖摇搗捣搧扇搵揾搶抢摑掴摜掼摟搂摯挚摳抠摶抟摺折摻掺撈捞撏挦撐撑撓挠撝㧑撟挢撣掸撥拨撫抚撲扑撳揿撻挞撾挝撿捡擁拥擄掳擇择擊击擋挡擓㧟擔担據据擠挤擡抬擣捣擬拟擯摈擰拧擱搁擲掷擴扩擷撷擺摆擻擞擼撸擽㧰擾扰攄摅攆撵攏拢攔拦攖撄攙搀攛撺攜携攝摄攢攒攣挛攤摊攪搅攬揽敎教敓敚敗败敘叙敵敌數数斂敛斃毙斆敩斕斓斬斩斷断於于旂旗旣既昇升時时晉晋晛𬀪晝昼暈晕暉晖暐𬀩暘旸暢畅暫暂曄晔曆历曇昙曉晓曏向曖暧曠旷曥𣆐曨昽曬晒書书會会朥𦛨朧胧朮术東东枴拐柵栅柺拐査查桱𣐕桿杆梔栀梘枧梜𬂩條条梟枭梲棁棄弃棊棋棖枨棗枣棟栋棡㭎棧栈棲栖棶梾椏桠椲㭏楊杨楓枫楨桢業业極极榘矩榦干榪杩榮荣榲榅榿桤構构槍枪槓杠槤梿槧椠槨椁槮椮槳桨槶椢槼椝樁桩樂乐樅枞樑梁樓楼標标樞枢樢㭤樣样樧榝樫㭴樳桪樸朴樹树樺桦樿椫橈桡橋桥機机橢椭橫横橯𣓿檁檩檉柽檔档檜桧檟槚檢检檣樯檮梼檯台檳槟檸柠檻槛櫃柜櫍𬃊櫓橹櫚榈櫛栉櫝椟櫞橼櫟栎櫥橱櫧槠櫨栌櫪枥櫫橥櫬榇櫱蘖櫳栊櫸榉櫻樱欄栏欅榉權权欏椤欒栾欓𣗋欖榄欞棂欽钦歎叹歐欧歟欤歡欢歲岁歷历歸归歿殁殘残殞殒殤殇殨㱮殫殚殭僵殮殓殯殡殰㱩殲歼殺杀殻壳殼壳毀毁毆殴毿毵氂牦氈毡氌氇氣气氫氢氬氩氳氲氾泛汎泛汙污決决沒没沖冲況况泝溯洩泄洶汹浹浃浿𬇙涇泾涗涚涼凉淒凄淚泪淥渌淨净淩凌淪沦淵渊淶涞淺浅渙涣減减渢沨渦涡測测渾浑湊凑湋𣲗湞浈湧涌湯汤溈沩準准溝沟溫温溮浉溳涢溼湿滄沧滅灭滌涤滎荥滙汇滬沪滯滞滲渗滷卤滸浒滻浐滾滚滿满漁渔漊溇漍𬇹漚沤漢汉漣涟漬渍漲涨漵溆漸渐漿浆潁颍潑泼潔洁潕𣲘潙沩潚㴋潛潜潤润潯浔潰溃潷滗潿涠澀涩澆浇澇涝澐沄澗涧澠渑澤泽澦滪澩泶澫𬇕澮浍澱淀澾㳠濁浊濃浓濄㳡濆𣸣濕湿濘泞濚溁濛蒙濜浕濟济濤涛濧㳔濫滥濰潍濱滨濺溅濼泺濾滤瀂澛瀅滢瀆渎瀇㲿瀉泻瀋沈瀏浏瀕濒瀘泸瀝沥瀟潇瀠潆瀦潴瀧泷瀨濑瀰弥瀲潋瀾澜灃沣灄滠灑洒灒𪷽灕漓灘滩灙𣺼灝灏灡㳕灣湾灤滦灧滟灩滟災灾為为烏乌烴烃無无煉炼煒炜煙烟煢茕煥焕煩烦煬炀煱㶽熅煴熒荧熗炝熰𬉼熱热熲颎熾炽燀𬊤燁烨燈灯燉炖燒烧燖𬊈燙烫燜焖營营燦灿燬毁燭烛燴烩燶㶶燻熏燼烬燾焘爍烁爐炉爛烂爭争爲为爺爷爾尔牀床牆墙牘牍牴抵牽牵犖荦犛牦犢犊犧牺狀状狹狭狽狈猙狰猶犹猻狲獁犸獃呆獄狱獅狮獎奖獨独獪狯獫猃獮狝獰狞獱㺍獲获獵猎獷犷獸兽獺獭獻献獼猕玀猡現现琱雕琺珐琿珲瑋玮瑒玚瑣琐瑤瑶瑩莹瑪玛瑲玱璉琏璊𫞩璕𬍤璗𬍡璡琎璣玑璦瑷璫珰璯㻅環环璵玙璸瑸璽玺璿璇瓅𬍛瓊琼瓏珑瓔璎瓚瓒瓛𤩽甌瓯甕瓮產产産产畝亩畢毕畫画異异畵画當当疇畴疊叠痙痉痠酸痾疴瘂痖瘋疯瘍疡瘓痪瘞瘗瘡疮瘧疟瘮瘆瘲疭瘺瘘瘻瘘療疗癆痨癇痫癉瘅癒愈癘疠癟瘪癡痴癢痒癤疖癥症癧疬癩癞癬癣癭瘿癮瘾癰痈癱瘫癲癫發发皁皂皚皑皰疱皸皲皺皱盃杯盜盗盞盏盡尽監监盤盘盧卢盪荡眞真眥眦眾众睍𪾢睏困睜睁睞睐瞘眍瞜䁖瞞瞒瞶瞆瞼睑矇蒙矓眬矚瞩矯矫硃朱硜硁硤硖硨砗硯砚碕埼碩硕碭砀碸砜確确碼码碽䂵磑硙磚砖磠硵磣碜磧碛磯矶磽硗磾䃅礄硚礎础礐𬒈礙碍礦矿礪砺礫砾礬矾礱砻祕秘祿禄禍祸禎祯禕祎禡祃禦御禪禅禮礼禰祢禱祷禿秃秈籼稅税稈秆稏䅉稜棱稟禀種种稱称穀谷穇䅟穌稣積积穎颖穠秾穡穑穢秽穩稳穫获穭穞窩窝窪洼窮穷窯窑窵窎窶窭窺窥竄窜竅窍竇窦竈灶竊窃竪竖競竞筆笔筍笋筧笕筴䇲箇个箋笺箏筝箚札節节範范築筑篋箧篔筼篠筿篢𬕂篤笃篩筛篳筚篸𥮾簀箦簍篓簑蓑簞箪簡简簣篑簫箫簹筜簽签簾帘籃篮籅𥫣籌筹籔䉤籙箓籛篯籜箨籟籁籠笼籤签籩笾籪簖籬篱籮箩籲吁粵粤糉粽糝糁糞粪糧粮糰团糲粝糴籴糶粜糹纟糾纠紀纪紂纣紃𬘓約约紅红紆纡紇纥紈纨紉纫紋纹納纳紐纽紓纾純纯紕纰紖纼紗纱紘纮紙纸級级紛纷紜纭紝纴紞𬘘紡纺紬䌷紮扎細细紱绂紲绁紳绅紵纻紹绍紺绀紼绋紿绐絀绌終终絃弦組组絅䌹絆绊絎绗結结絕绝絛绦絝绔絞绞絡络絢绚給给絨绒絪𬘡絰绖統统絲丝絳绛絶绝絹绢絺𫄨綁绑綃绡綄𬘫綆绠綈绨綉绣綌绤綎𬘩綏绥綐䌼綑捆經经綖𫄧綜综綝𬘭綞缍綠绿綡𫟅綢绸綣绻綧𬘯綪𬘬綫线綬绶維维綯绹綰绾綱纲網网綳绷綴缀綵彩綸纶綹绺綺绮綻绽綽绰綾绫綿绵緄绲緇缁緊紧緋绯緑绿緒绪緓绬緔绱緗缃緘缄緙缂線线緝缉緞缎締缔緡缗緣缘緦缌編编緩缓緬缅緯纬緱缑緲缈練练緶缏緹缇緻致緼缊縈萦縉缙縊缢縋缒縐绉縑缣縕缊縗缞縛缚縝缜縞缟縟缛縣县縧绦縫缝縭缡縮缩縯𬙂縱纵縲缧縳䌸縴纤縵缦縶絷縷缕縹缥總总績绩繃绷繅缫繆缪繒缯織织繕缮繚缭繞绕繡绣繢缋繩绳繪绘繫系繭茧繮缰繯缳繰缲繳缴繶𫄷繸䍁繹绎繻𦈡繼继繽缤繾缱繿䍀纁𫄸纆𬙊纇颣纈缬纊纩續续纍累纏缠纓缨纔才纕𬙋纖纤纘缵纜缆缽钵罃䓨罈坛罌罂罎坛罰罚罵骂罷罢羅罗羆罴羈羁羋芈羣群羥羟羨羡義义羶膻習习翫玩翬翚翹翘翽翙耬耧耮耢聖圣聞闻聯联聰聪聲声聳耸聵聩聶聂職职聹聍聽听聾聋肅肃脅胁脈脉脛胫脣唇脩修脫脱脹胀腎肾腖胨腡脶腦脑腫肿腳脚腸肠膃腽膕腘膚肤膞䏝膠胶膢𦝼膩腻膽胆膾脍膿脓臉脸臍脐臏膑臘腊臚胪臟脏臠脔臢臜臥卧臨临臺台與与興兴舉举舊旧舖铺舘馆艙舱艤舣艦舰艫舻艱艰艷艳芻刍苧苎茲兹荊荆莊庄莖茎莢荚莧苋華华菴庵菸烟萇苌萊莱萬万萴荝萵莴葉叶葒荭葤荮葦苇葯药葷荤蒍𫇭蒐搜蒓莼蒔莳蒕蒀蒞莅蒼苍蓀荪蓆席蓋盖蓮莲蓯苁蓴莼蓽荜蔄𬜬蔔卜蔘参蔞蒌蔣蒋蔥葱蔦茑蔭荫蔯𫈟蔿𫇭蕁荨蕆蒇蕎荞蕒荬蕓芸蕕莸蕘荛蕢蒉蕩荡蕪芜蕭萧蕷蓣薀蕰薈荟薊蓟薌芗薑姜薔蔷薘荙薟莶薦荐薩萨薴苧薵䓓薹苔薺荠藍蓝藎荩藝艺藥药藪薮藭䓖藴蕴藶苈藹蔼藺蔺蘀萚蘄蕲蘆芦蘇苏蘊蕴蘋苹蘚藓蘞蔹蘟𦻕蘢茏蘭兰蘺蓠蘿萝虆蔂虉𬟁處处虛虚虜虏號号虧亏虯虬蛺蛱蛻蜕蜆蚬蝀𬟽蝕蚀蝟猬蝦虾蝨虱蝸蜗螄蛳螞蚂螢萤螮䗖螻蝼螿螀蟄蛰蟈蝈蟎螨蟣虮蟬蝉蟯蛲蟲虫蟳𫊻蟶蛏蟻蚁蠁蚃蠅蝇蠆虿蠍蝎蠐蛴蠑蝾蠔蚝蠟蜡蠣蛎蠨蟏蠱蛊蠶蚕蠻蛮衆众衊蔑術术衕同衚胡衛卫衝冲袞衮袷夹裊袅裏里補补裝装裡里製制複复褌裈褘袆褲裤褳裢褸褛褻亵襀𫌀襇裥襉裥襏袯襖袄襝裣襠裆襤褴襪袜襬摆襯衬襲袭襴襕覈核見见覎觃規规覓觅視视覘觇覡觋覥觍覦觎親亲覬觊覯觏覲觐覷觑覺觉覽览覿觌觀观觴觞觶觯觸触訁讠訂订訃讣計计訊讯訌讧討讨訏𬣙訐讦訒讱訓训訕讪訖讫託托記记訛讹訝讶訟讼訢䜣訣诀訥讷訩讻訪访設设許许訴诉訶诃診诊註注証证詀𧮪詁诂詆诋詎讵詐诈詒诒詔诏評评詖诐詗诇詘诎詛诅詝𬣞詞词詠咏詡诩詢询詣诣試试詩诗詪𬣳詫诧詬诟詭诡詮诠詰诘話话該该詳详詵诜詷𫍣詼诙詿诖誄诔誅诛誆诓誇夸誌志認认誑诳誒诶誕诞誘诱誚诮語语誠诚誡诫誣诬誤误誥诰誦诵誨诲說说説说誰谁課课誶谇誹诽誼谊誾訚調调諂谄諄谆談谈諉诿請请諍诤諏诹諑诼諒谅諓𬣡論论諗谂諛谀諜谍諝谞諞谝諟𬤊諡谥諢诨諤谔諦谛諧谐諫谏諭谕諮咨諱讳諲𬤇諳谙諴𫍯諶谌諷讽諸诸諺谚諼谖諾诺謀谋謁谒謂谓謄誊謅诌謊谎謎谜謏𫍲謐谧謔谑謖谡謗谤謙谦謚谥講讲謝谢謠谣謡谣謨谟謫谪謬谬謭谫謳讴謹谨謾谩譁哗證证譎谲譏讥譓𬤝譖谮識识譙谯譚谭譜谱譞𫍽譟噪譫谵譭毁譯译議议譴谴護护譸诪譽誉譾谫讀读讅谉變变讋詟讌䜩讎雠讒谗讓让讕谰讖谶讚赞讜谠讞谳谿溪豈岂豎竖豐丰豔艳豬猪豶豮貍狸貓猫貙䝙貝贝貞贞貟贠負负財财貢贡貧贫貨货販贩貪贪貫贯責责貯贮貰贳貲赀貳贰貴贵貶贬買买貸贷貺贶費费貼贴貽贻貿贸賀贺賁贲賂赂賃赁賄贿賅赅資资賈贾賊贼賑赈賒赊賓宾賕赇賙赒賚赉賜赐賞赏賠赔賡赓賢贤賣卖賤贱賦赋賧赕質质賫赍賬账賭赌賰䞐賴赖賵赗賺赚賻赙購购賽赛賾赜贄贽贅赘贇赟贈赠贊赞贋赝贍赡贏赢贐赆贓赃贔赑贖赎贗赝贛赣贜赃赬赪趕赶趙赵趨趋趲趱跡迹踐践踰逾踴踊蹌跄蹕跸蹟迹蹠跖蹣蹒蹤踪蹺跷躂跶躉趸躊踌躋跻躍跃躎䟢躑踯躒跞躓踬躕蹰躚跹躡蹑躥蹿躦躜躪躏軀躯車车軋轧軌轨軍军軏𫐄軑轪軒轩軔轫軛轭軝𬨂軟软軤轷軫轸軲轱軸轴軹轵軺轺軻轲軼轶軾轼較较輄𨐈輅辂輇辁輈辀載载輊轾輋𪨶輒辄輓挽輔辅輕轻輗𫐐輛辆輜辎輝辉輞辋輟辍輥辊輦辇輩辈輪轮輬辌輮𫐓輯辑輳辏輶𬨎輸输輻辐輼辒輾辗輿舆轀辒轂毂轄辖轅辕轆辘轉转轍辙轎轿轔辚轟轰轡辔轢轹轤轳辦办辭辞辮辫辯辩農农迴回逕径這这連连週周進进遊游運运過过達达違违遙遥遜逊遞递遠远遡溯適适遲迟遶绕遷迁選选遺遗遼辽邁迈還还邇迩邊边邏逻邐逦郟郏郵邮鄆郓鄉乡鄒邹鄔邬鄖郧鄧邓鄩𬩽鄭郑鄰邻鄲郸鄳𫑡鄴邺鄶郐鄺邝酇酂酈郦醃腌醖酝醜丑醞酝醟蒏醣糖醫医醬酱醱酦醲𬪩釀酿釁衅釃酾釅酽釋释釐厘釒钅釓钆釔钇釕钌釗钊釘钉釙钋針针釣钓釤钐釦扣釧钏釩钒釴𬬩釵钗釷钍釹钕釺钎釾䥺釿𬬱鈀钯鈁钫鈃钘鈄钭鈅钥鈇𫓧鈈钚鈉钠鈍钝鈎钩鈐钤鈑钣鈒钑鈔钞鈕钮鈞钧鈡钟鈣钙鈥钬鈦钛鈧钪鈮铌鈰铈鈳钶鈴铃鈷钴鈸钹鈹铍鈺钰鈽钸鈾铀鈿钿鉀钾鉅巨鉆钻鉈铊鉉铉鉊𬬿鉋铇鉍铋鉑铂鉕钷鉗钳鉚铆鉛铅鉝𫟷鉞钺鉢钵鉤钩鉥𬬸鉦钲鉧𬭁鉬钼鉭钽鉮𬬹鉳锫鉶铏鉷𫟹鉸铰鉺铒鉻铬鉿铪銀银銃铳銅铜銈𫓯銍铚銑铣銓铨銖铢銘铭銚铫銛铦銜衔銠铑銣铷銥铱銦铟銨铵銩铥銪铕銫铯銬铐銱铞銳锐銶𨱇銷销銹锈銻锑銼锉鋁铝鋃锒鋅锌鋇钡鋌铤鋏铗鋐𬭎鋒锋鋗𫓶鋙铻鋝锊鋟锓鋣铘鋤锄鋥锃鋦锔鋨锇鋩铓鋪铺鋭锐鋮铖鋯锆鋰锂鋱铽鋶锍鋸锯鋹𬬮鋼钢錀𬬭錁锞錄录錆锖錇锫錈锩錏铔錐锥錒锕錕锟錘锤錙锱錚铮錛锛錞𬭚錟锬錠锭錡锜錢钱錤𫓹錦锦錨锚錩锠錫锡錮锢錯错録录錳锰錶表錸铼錼镎鍀锝鍁锨鍃锪鍅钫鍆钔鍇锴鍈锳鍊炼鍋锅鍍镀鍔锷鍘铡鍚钖鍛锻鍠锽鍤锸鍥锲鍩锘鍬锹鍭𬭤鍰锾鍵键鍶锶鍺锗鍼针鍾钟鎂镁鎄锿鎇镅鎊镑鎌镰鎓𬭩鎔镕鎖锁鎘镉鎚锤鎛镈鎝𨱏鎡镃鎢钨鎣蓥鎦镏鎧铠鎩铩鎪锼鎬镐鎭镇鎮镇鎰镒鎲镋鎳镍鎵镓鎶鿔鎸镌鎿镎鏃镞鏇旋鏈链鏌镆鏍镙鏏𬭬鏐镠鏑镝鏗铿鏘锵鏜镗鏝镘鏞镛鏟铲鏡镜鏢镖鏤镂鏨錾鏰镚鏵铧鏷镤鏹镪鏺䥽鏻𬭸鏽锈鐃铙鐄𨱑鐇𫔍鐋铴鐍𫔎鐏𨱔鐐镣鐒铹鐓镦鐔镡鐘钟鐙镫鐝镢鐠镨鐥䦅鐦锎鐧锏鐨镄鐩𬭼鐫镌鐮镰鐯䦃鐲镯鐳镭鐵铁鐶镮鐸铎鐺铛鐽𫟼鐿镱鑄铸鑊镬鑌镔鑑鉴鑒鉴鑔镲鑕锧鑞镴鑠铄鑣镳鑥镥鑪𬬻鑭镧鑰钥鑱镵鑲镶鑷镊鑹镩鑼锣鑽钻鑾銮鑿凿钁镢钂镋長长門门閂闩閃闪閆闫閈闬閉闭開开閌闶閎闳閏闰閑闲閒闲間间閔闵閘闸閡阂閣阁閤合閥阀閨闺閩闽閫阃閬阆閭闾閱阅閲阅閶阊閹阉閻阎閼阏閽阍閾阈閿阌闃阒闆板闇暗闈闱闉𬮱闊阔闋阕闌阑闍阇闐阗闑𫔶闒阘闓闿闔阖闕阙闖闯關关闞阚闠阓闡阐闢辟闤阛闥闼陘陉陝陕陞升陣阵陰阴陳陈陸陆陽阳隉陧隊队階阶隑𬮿隕陨際际隤𬯎隨随險险隮𬯀隯陦隱隐隴陇隸隶隻只雋隽雖虽雙双雛雏雜杂雞鸡離离難难雲云電电霑沾霢霡霧雾霽霁靂雳靄霭靆叇靈灵靉叆靚靓靜静靝靔靦腼靨靥鞏巩鞝绱鞦秋鞽鞒韁缰韃鞑韆千韉鞯韋韦韌韧韍韨韓韩韙韪韜韬韝鞲韞韫韻韵響响頁页頂顶頃顷項项順顺頇顸須须頊顼頌颂頍𫠆頎颀頏颃預预頑顽頒颁頓顿頔𬱖頗颇領领頜颌頠𬱟頡颉頤颐頦颏頫𫖯頭头頮颒頰颊頲颋頴颕頵𫖳頷颔頸颈頹颓頻频頽颓顆颗題题額额顎颚顏颜顒颙顓颛顔颜顗𫖮願愿顙颡顛颠類类顢颟顥颢顧顾顫颤顬颥顯显顰颦顱颅顳颞顴颧風风颭飐颮飑颯飒颱台颳刮颶飓颸飔颺飏颻飖颼飕飀飗飄飘飆飙飈飚飛飞飠饣飢饥飣饤飥饦飩饨飪饪飫饫飭饬飯饭飱飧飲饮飴饴飼饲飽饱飾饰飿饳餃饺餄饸餅饼餈糍餉饷養养餌饵餎饹餏饻餑饽餒馁餓饿餕馂餖饾餗𫗧餘余餚肴餛馄餜馃餞饯餡馅館馆餬糊餱糇餳饧餵喂餶馉餷馇餸𩠌餺馎餼饩餾馏餿馊饁馌饃馍饅馒饈馐饉馑饊馓饋馈饌馔饑饥饒饶饗飨饘𫗴饜餍饞馋饢馕馬马馭驭馮冯馱驮馳驰馴驯馹驲馼𫘜駁驳駃𫘝駉𬳶駐驻駑驽駒驹駓𬳵駔驵駕驾駘骀駙驸駛驶駝驼駟驷駡骂駢骈駪𬳽駭骇駰骃駱骆駸骎駼𬳿駿骏騁骋騂骍騄𫘧騅骓騊𫘦騌骔騍骒騎骑騏骐騑𬴂騖骛騙骗騞𬴃騠𫘨騤骙騧䯄騫骞騭骘騮骝騰腾騱𫘬騵𫘪騶驺騷骚騸骟騾骡驀蓦驁骜驂骖驃骠驄骢驅驱驊骅驌骕驍骁驎𬴊驏骣驕骄驗验驚惊驛驿驟骤驢驴驤骧驥骥驦骦驪骊驫骉骯肮髏髅髒脏體体髕髌髖髋髮发鬆松鬍胡鬚须鬢鬓鬥斗鬧闹鬨哄鬩阋鬮阄鬱郁鬹鬶魎魉魘魇魚鱼魛鱽魟𫚉魢鱾魨鲀魯鲁魴鲂魷鱿魺鲄鮀𬶍鮁鲅鮃鲆鮆𫚖鮈𬶋鮊鲌鮋鲉鮍鲏鮎鲇鮐鲐鮑鲍鮒鲋鮓鲊鮚鲒鮜鲘鮝鲞鮞鲕鮟𩽾鮠𬶏鮡𬶐鮣䲟鮦鲖鮪鲔鮫鲛鮭鲑鮮鲜鮳鲓鮶鲪鮸𩾃鮺鲝鯀鲧鯁鲠鯇鲩鯉鲤鯊鲨鯒鲬鯔鲻鯕鲯鯖鲭鯗鲞鯛鲷鯝鲴鯡鲱鯢鲵鯤鲲鯧鲳鯨鲸鯪鲮鯫鲰鯰鲶鯴鲺鯷鳀鯻𬶟鯽鲫鯿鳊鰁鳈鰂鲗鰃鳂鰆䲠鰈鲽鰉鳇鰊𬶠鰌䲡鰍鳅鰏鲾鰐鳄鰒鳆鰓鳃鰛鳁鰜鳒鰟鳑鰠鳋鰣鲥鰤𫚕鰥鳏鰧䲢鰨鳎鰩鳐鰭鳍鰮鳁鰱鲢鰲鳌鰳鳓鰵鳘鰶𬶭鰷鲦鰹鲣鰺鲹鰻鳗鰼鳛鰾鳔鱀𬶨鱂鳉鱅鳙鱇𩾌鱈鳕鱉鳖鱒鳟鱔鳝鱖鳜鱗鳞鱘鲟鱚𬶮鱝鲼鱟鲎鱠鲙鱣鳣鱤鳡鱧鳢鱨鲿鱭鲚鱯鳠鱲𫚭鱷鳄鱸鲈鱺鲡鳥鸟鳧凫鳩鸠鳬凫鳲鸤鳳凤鳴鸣鳶鸢鳾䴓鴆鸩鴇鸨鴉鸦鴒鸰鴕鸵鴛鸳鴝鸲鴞鸮鴟鸱鴣鸪鴦鸯鴨鸭鴯鸸鴰鸹鴴鸻鴷䴕鴻鸿鴿鸽鵁䴔鵂鸺鵃鸼鵏𬷕鵐鹀鵑鹃鵒鹆鵓鹁鵜鹈鵝鹅鵟𫛭鵠鹄鵡鹉鵪鹌鵬鹏鵮鹐鵯鹎鵰雕鵲鹊鵷鹓鵾鹍鶄䴖鶇鸫鶉鹑鶊鹒鶓鹋鶖鹙鶘鹕鶚鹗鶠𬸘鶡鹖鶥鹛鶩鹜鶪䴗鶬鸧鶯莺鶱𬸣鶲鹟鶴鹤鶹鹠鶺鹡鶻鹘鶼鹣鶿鹚鷀鹚鷁鹢鷂鹞鷄鸡鷉䴘鷊鹝鷓鹧鷖鹥鷗鸥鷙鸷鷚鹨鷟𬸦鷥鸶鷦鹪鷫鹔鷭𬸪鷯鹩鷲鹫鷳鹇鷴鹇鷸鹬鷹鹰鷺鹭鷽鸴鸂㶉鸇鹯鸊䴙鸌鹱鸏鹲鸑𬸚鸕鸬鸘鹴鸚鹦鸛鹳鸝鹂鸞鸾鹵卤鹹咸鹺鹾鹼碱鹽盐麗丽麥麦麩麸麪面麫面麬𤿲麯曲麳𪎌麴曲麵面麼么麽么黃黄黌黉點点黨党黲黪黴霉黶黡黷黩黽黾黿鼋鼂鼌鼉鼍鼕冬鼴鼹齊齐齋斋齎赍齏齑齒齿齔龀齕龁齗龂齘𬹼齙龅齜龇齟龃齠龆齡龄齣出齦龈齧啮齪龊齬龉齮𬺈齯𫠜齲龋齶腭齷龌齼𬺓龍龙龎厐龐庞龑䶮龔龚龕龛龜龟鿁䜤鿓鿒𠁞𠀾𠗣㓆𡃕𠴛𡅏𠲥𡑍𫭼𡑭𡋗𡓾𡋀𡔖𡍣𡞵㛟𡠹㛿𡢃㛠𡮉𡭜𡮣𡭬𡳳𡳃𡻕岁𡾱㟜𢣚𢘝𢶫𢫞𢹿𢬦𣈶暅𣙎㭣𣞻𣘓𣠩𣞎𣠲𣑶𣯶毶𣾷㳢𤁣𣺽𤅶𣷷𤓩𤊰𤪺㻘𤫩㻏𤳸𤳄𥊝𥅿𥌃𥅘𥕥𥐰𥖅𥐯𥗽𬒗𥢢䅪𥸠𥮋𥼽𥹥𦘧𡳒𦣎𦟗𦪙䑽𧜗䘞𧜵䙊𧝞䘛𧟀𧝧𧩙䜥𧵳䞌𧶧䞎𨊰䢀𨊸䢁𨋢䢂𨤻𨤰𨦫䦀𨧀𬭊𨧜䦁𨨏𬭛𨭆𬭶𨭎𬭳𨯅䥿𩞯䭪𩠴𩠠𩣑䯃𩶘䲞𰻞𰻝";
const COMMON_ENTRIES = [["你好", "nǐhǎo", "xin chào", "hello", "chào|chào bạn"], ["您好", "nínhǎo", "xin chào (kính ngữ)", "hello (polite)", "chào ngài"], ["谢谢", "xièxie", "cảm ơn", "thank you", "cám ơn"], ["再见", "zàijiàn", "tạm biệt", "goodbye", "chào tạm biệt"], ["对不起", "duìbuqǐ", "xin lỗi", "sorry", ""], ["没关系", "méiguānxi", "không sao", "it doesn't matter", "không có gì"], ["请", "qǐng", "mời, xin mời", "please", "mời"], ["礼貌", "lǐmào", "lễ phép, lịch sự", "politeness; manners", "lễ phép|lịch sự"], ["学习", "xuéxí", "học tập", "to study; to learn", "học"], ["学生", "xuésheng", "học sinh, sinh viên", "student", ""], ["老师", "lǎoshī", "giáo viên, thầy cô", "teacher", "thầy giáo|cô giáo"], ["学校", "xuéxiào", "trường học", "school", "trường"], ["中文", "zhōngwén", "tiếng Trung", "Chinese language", ""], ["汉语", "hànyǔ", "tiếng Hán, tiếng Trung", "Chinese language", ""], ["汉字", "hànzì", "chữ Hán", "Chinese character", ""], ["拼音", "pīnyīn", "phiên âm pinyin", "pinyin", ""], ["书", "shū", "sách", "book", "cuốn sách|quyển sách"], ["词典", "cídiǎn", "từ điển", "dictionary", ""], ["朋友", "péngyou", "bạn bè", "friend", "bạn"], ["我", "wǒ", "tôi, mình", "I; me", "mình"], ["你", "nǐ", "bạn", "you", ""], ["他", "tā", "anh ấy, cậu ấy", "he; him", ""], ["她", "tā", "cô ấy", "she; her", ""], ["我们", "wǒmen", "chúng tôi, chúng mình", "we; us", "chúng mình"], ["你们", "nǐmen", "các bạn", "you (plural)", ""], ["他们", "tāmen", "họ", "they; them", ""], ["爱", "ài", "yêu, thích", "to love", ""], ["喜欢", "xǐhuan", "thích", "to like", ""], ["想", "xiǎng", "muốn, nghĩ, nhớ", "to want; to think; to miss", "muốn"], ["要", "yào", "cần, muốn", "to need; to want", "cần"], ["有", "yǒu", "có", "to have", ""], ["没有", "méiyǒu", "không có", "to not have", ""], ["是", "shì", "là", "to be", ""], ["不", "bù", "không", "not", ""], ["很", "hěn", "rất", "very", ""], ["也", "yě", "cũng", "also", ""], ["都", "dōu", "đều", "all", ""], ["和", "hé", "và", "and", ""], ["去", "qù", "đi", "to go", ""], ["来", "lái", "đến", "to come", "tới"], ["看", "kàn", "nhìn, xem", "to look; to watch", "xem"], ["听", "tīng", "nghe", "to listen", ""], ["说", "shuō", "nói", "to speak; to say", ""], ["读", "dú", "đọc", "to read", ""], ["写", "xiě", "viết", "to write", ""], ["吃", "chī", "ăn", "to eat", ""], ["喝", "hē", "uống", "to drink", ""], ["买", "mǎi", "mua", "to buy", ""], ["卖", "mài", "bán", "to sell", ""], ["做", "zuò", "làm", "to do; to make", ""], ["工作", "gōngzuò", "công việc, làm việc", "work; to work", "việc làm"], ["睡觉", "shuìjiào", "ngủ", "to sleep", "đi ngủ"], ["起床", "qǐchuáng", "thức dậy", "to get up", ""], ["走", "zǒu", "đi bộ, rời đi", "to walk; to leave", ""], ["跑", "pǎo", "chạy", "to run", ""], ["坐", "zuò", "ngồi", "to sit", ""], ["站", "zhàn", "đứng", "to stand", ""], ["笑", "xiào", "cười", "to laugh; to smile", ""], ["哭", "kū", "khóc", "to cry", ""], ["知道", "zhīdào", "biết", "to know", ""], ["认识", "rènshi", "quen biết", "to know (a person)", ""], ["懂", "dǒng", "hiểu", "to understand", ""], ["猫", "māo", "con mèo", "cat", "mèo"], ["狗", "gǒu", "con chó", "dog", "chó"], ["鸟", "niǎo", "con chim", "bird", "chim"], ["鱼", "yú", "con cá", "fish", "cá"], ["马", "mǎ", "con ngựa", "horse", "ngựa"], ["兔子", "tùzi", "con thỏ", "rabbit", "thỏ"], ["熊猫", "xióngmāo", "gấu trúc", "panda", ""], ["老虎", "lǎohǔ", "con hổ", "tiger", "hổ"], ["大象", "dàxiàng", "con voi", "elephant", "voi"], ["猴子", "hóuzi", "con khỉ", "monkey", "khỉ"], ["猪", "zhū", "con heo, con lợn", "pig", "heo|lợn"], ["牛", "niú", "con bò", "ox; cow", "bò"], ["羊", "yáng", "con dê, con cừu", "sheep; goat", "dê|cừu"], ["鸡", "jī", "con gà", "chicken", "gà"], ["鸭子", "yāzi", "con vịt", "duck", "vịt"], ["美国", "měiguó", "nước Mỹ, Hoa Kỳ", "United States", "Mỹ|Hoa Kỳ|nước Mỹ"], ["中国", "zhōngguó", "Trung Quốc", "China", "nước Trung Quốc"], ["越南", "yuènán", "Việt Nam", "Vietnam", "nước Việt Nam"], ["日本", "rìběn", "Nhật Bản", "Japan", "nước Nhật"], ["韩国", "hánguó", "Hàn Quốc", "South Korea", "nước Hàn"], ["泰国", "tàiguó", "Thái Lan", "Thailand", ""], ["英国", "yīngguó", "nước Anh", "United Kingdom", "Anh"], ["法国", "fǎguó", "nước Pháp", "France", "Pháp"], ["德国", "déguó", "nước Đức", "Germany", "Đức"], ["俄罗斯", "éluósī", "nước Nga", "Russia", "Nga"], ["北京", "běijīng", "Bắc Kinh", "Beijing", ""], ["上海", "shànghǎi", "Thượng Hải", "Shanghai", ""], ["河内", "hénèi", "Hà Nội", "Hanoi", ""], ["水", "shuǐ", "nước", "water", ""], ["茶", "chá", "trà, chè", "tea", "chè"], ["咖啡", "kāfēi", "cà phê", "coffee", ""], ["米饭", "mǐfàn", "cơm", "cooked rice", ""], ["面条", "miàntiáo", "mì sợi", "noodles", "mì"], ["面包", "miànbāo", "bánh mì", "bread", ""], ["水果", "shuǐguǒ", "trái cây, hoa quả", "fruit", "hoa quả"], ["苹果", "píngguǒ", "táo", "apple", "quả táo"], ["香蕉", "xiāngjiāo", "chuối", "banana", "quả chuối"], ["西瓜", "xīguā", "dưa hấu", "watermelon", ""], ["牛奶", "niúnǎi", "sữa bò", "milk", "sữa"], ["鸡蛋", "jīdàn", "trứng gà", "egg", "trứng"], ["肉", "ròu", "thịt", "meat", ""], ["菜", "cài", "rau, món ăn", "vegetable; dish", "rau"], ["家", "jiā", "nhà, gia đình", "home; family", "gia đình"], ["爸爸", "bàba", "bố, ba", "father", "bố|ba|cha"], ["妈妈", "māma", "mẹ, má", "mother", "mẹ|má"], ["哥哥", "gēge", "anh trai", "elder brother", "anh"], ["姐姐", "jiějie", "chị gái", "elder sister", "chị"], ["弟弟", "dìdi", "em trai", "younger brother", ""], ["妹妹", "mèimei", "em gái", "younger sister", ""], ["孩子", "háizi", "trẻ con, con cái", "child", "con"], ["人", "rén", "người", "person", ""], ["男人", "nánrén", "đàn ông", "man", ""], ["女人", "nǚrén", "phụ nữ", "woman", ""], ["今天", "jīntiān", "hôm nay", "today", ""], ["明天", "míngtiān", "ngày mai", "tomorrow", ""], ["昨天", "zuótiān", "hôm qua", "yesterday", ""], ["现在", "xiànzài", "bây giờ", "now", ""], ["早上", "zǎoshang", "buổi sáng", "morning", "sáng"], ["晚上", "wǎnshang", "buổi tối", "evening", "tối"], ["时间", "shíjiān", "thời gian", "time", ""], ["年", "nián", "năm", "year", ""], ["月", "yuè", "tháng, mặt trăng", "month; moon", ""], ["日", "rì", "ngày, mặt trời", "day; sun", ""], ["星期", "xīngqī", "tuần, thứ", "week", ""], ["生日", "shēngrì", "sinh nhật", "birthday", ""], ["天气", "tiānqì", "thời tiết", "weather", ""], ["雨", "yǔ", "mưa", "rain", ""], ["雪", "xuě", "tuyết", "snow", ""], ["风", "fēng", "gió", "wind", ""], ["太阳", "tàiyáng", "mặt trời", "sun", ""], ["月亮", "yuèliang", "mặt trăng", "moon", ""], ["星星", "xīngxing", "ngôi sao", "star", "sao"], ["山", "shān", "núi", "mountain", ""], ["海", "hǎi", "biển", "sea", ""], ["河", "hé", "sông", "river", ""], ["树", "shù", "cây", "tree", ""], ["花", "huā", "hoa", "flower", ""], ["草", "cǎo", "cỏ", "grass", ""], ["大", "dà", "to, lớn", "big", "lớn|to"], ["小", "xiǎo", "nhỏ, bé", "small", "bé"], ["好", "hǎo", "tốt, khỏe", "good", "tốt"], ["坏", "huài", "xấu, hỏng", "bad", "hỏng"], ["新", "xīn", "mới", "new", ""], ["旧", "jiù", "cũ", "old (thing)", ""], ["快", "kuài", "nhanh", "fast", ""], ["慢", "màn", "chậm", "slow", ""], ["多", "duō", "nhiều", "many; much", ""], ["少", "shǎo", "ít", "few; little", ""], ["高", "gāo", "cao", "tall; high", ""], ["长", "cháng", "dài", "long", ""], ["漂亮", "piàoliang", "đẹp, xinh đẹp", "beautiful", "xinh"], ["可爱", "kě'ài", "dễ thương, đáng yêu", "cute", "đáng yêu"], ["高兴", "gāoxìng", "vui vẻ, vui mừng", "happy", "vui"], ["快乐", "kuàilè", "vui vẻ, hạnh phúc", "happy; joyful", "hạnh phúc"], ["累", "lèi", "mệt", "tired", ""], ["饿", "è", "đói", "hungry", ""], ["渴", "kě", "khát", "thirsty", ""], ["忙", "máng", "bận", "busy", ""], ["热", "rè", "nóng", "hot", ""], ["冷", "lěng", "lạnh", "cold", ""], ["红色", "hóngsè", "màu đỏ", "red", "đỏ"], ["蓝色", "lánsè", "màu xanh dương", "blue", "xanh dương"], ["绿色", "lǜsè", "màu xanh lá", "green", "xanh lá"], ["黄色", "huángsè", "màu vàng", "yellow", "vàng"], ["白色", "báisè", "màu trắng", "white", "trắng"], ["黑色", "hēisè", "màu đen", "black", "đen"], ["粉色", "fěnsè", "màu hồng", "pink", "hồng"], ["紫色", "zǐsè", "màu tím", "purple", "tím"], ["一", "yī", "một", "one", "số một"], ["二", "èr", "hai", "two", "số hai"], ["三", "sān", "ba", "three", "số ba"], ["四", "sì", "bốn", "four", "số bốn"], ["五", "wǔ", "năm (số 5)", "five", "số năm"], ["六", "liù", "sáu", "six", "số sáu"], ["七", "qī", "bảy", "seven", "số bảy"], ["八", "bā", "tám", "eight", "số tám"], ["九", "jiǔ", "chín", "nine", "số chín"], ["十", "shí", "mười", "ten", "số mười"], ["百", "bǎi", "trăm", "hundred", "một trăm"], ["千", "qiān", "nghìn, ngàn", "thousand", "ngàn"], ["万", "wàn", "vạn, mười nghìn", "ten thousand", ""], ["钱", "qián", "tiền", "money", ""], ["手机", "shǒujī", "điện thoại di động", "mobile phone", "điện thoại"], ["电脑", "diànnǎo", "máy tính", "computer", ""], ["车", "chē", "xe", "car; vehicle", ""], ["飞机", "fēijī", "máy bay", "airplane", ""], ["火车", "huǒchē", "tàu hỏa", "train", "tàu"], ["船", "chuán", "thuyền, tàu thủy", "boat; ship", "thuyền"], ["路", "lù", "đường", "road", ""], ["城市", "chéngshì", "thành phố", "city", ""], ["商店", "shāngdiàn", "cửa hàng", "shop; store", ""], ["医院", "yīyuàn", "bệnh viện", "hospital", ""], ["饭店", "fàndiàn", "nhà hàng, khách sạn", "restaurant; hotel", "nhà hàng"], ["房间", "fángjiān", "phòng, căn phòng", "room", "phòng"], ["门", "mén", "cửa", "door", "cửa ra vào"], ["桌子", "zhuōzi", "cái bàn", "table", "bàn"], ["椅子", "yǐzi", "cái ghế", "chair", "ghế"], ["衣服", "yīfu", "quần áo", "clothes", "áo"], ["鞋", "xié", "giày", "shoe", "đôi giày"], ["帽子", "màozi", "mũ, nón", "hat", "mũ|nón"], ["眼睛", "yǎnjing", "mắt, đôi mắt", "eye", "mắt"], ["手", "shǒu", "tay", "hand", ""], ["脚", "jiǎo", "chân, bàn chân", "foot", "bàn chân"], ["头", "tóu", "đầu, cái đầu", "head", "cái đầu"], ["心", "xīn", "tim, trái tim", "heart", "trái tim"], ["身体", "shēntǐ", "cơ thể", "body", ""], ["头发", "tóufa", "tóc", "hair", ""], ["音乐", "yīnyuè", "âm nhạc, nhạc", "music", "nhạc"], ["电影", "diànyǐng", "phim, điện ảnh", "movie", "phim"], ["游戏", "yóuxì", "trò chơi", "game", ""], ["运动", "yùndòng", "thể thao, vận động", "sport; exercise", "thể thao"], ["旅游", "lǚyóu", "du lịch", "travel; tourism", ""], ["问题", "wèntí", "câu hỏi, vấn đề", "question; problem", "vấn đề"], ["回答", "huídá", "trả lời, câu trả lời", "to answer; answer", ""], ["考试", "kǎoshì", "kỳ thi, thi cử", "exam", "thi"], ["作业", "zuòyè", "bài tập về nhà", "homework", "bài tập"], ["课", "kè", "bài học, tiết học", "lesson; class", "bài học"], ["字", "zì", "chữ", "character; word", ""], ["词", "cí", "từ, từ vựng", "word", "từ vựng"], ["句子", "jùzi", "câu", "sentence", ""], ["意思", "yìsi", "ý nghĩa, nghĩa", "meaning", "nghĩa"], ["名字", "míngzi", "tên", "name", ""], ["节日", "jiérì", "ngày lễ, lễ hội", "festival; holiday", "lễ hội|ngày lễ"], ["礼物", "lǐwù", "quà, món quà", "gift", "quà|món quà"], ["新年", "xīnnián", "năm mới", "New Year", ""], ["春节", "chūnjié", "Tết Nguyên đán, Tết", "Spring Festival", "Tết"], ["生日快乐", "shēngrì kuàilè", "chúc mừng sinh nhật", "happy birthday", ""], ["早上好", "zǎoshang hǎo", "chào buổi sáng", "good morning", ""], ["晚安", "wǎn'ān", "chúc ngủ ngon", "good night", "ngủ ngon"], ["加油", "jiāyóu", "cố lên", "keep going; come on", ""], ["小心", "xiǎoxīn", "cẩn thận", "careful; be careful", ""], ["帮助", "bāngzhù", "giúp đỡ", "to help", "giúp"], ["欢迎", "huānyíng", "chào đón, hoan nghênh", "welcome", "hoan nghênh"], ["介绍", "jièshào", "giới thiệu", "to introduce", ""], ["问", "wèn", "hỏi", "to ask", ""], ["找", "zhǎo", "tìm, tìm kiếm", "to look for", "tìm kiếm"], ["给", "gěi", "cho, đưa", "to give", "đưa"], ["送", "sòng", "tặng, tiễn, gửi", "to give as gift; to send", "tặng"], ["玩", "wán", "chơi", "to play", ""], ["唱歌", "chànggē", "hát, ca hát", "to sing", "hát"], ["跳舞", "tiàowǔ", "nhảy múa, khiêu vũ", "to dance", "nhảy"], ["画画", "huàhuà", "vẽ tranh", "to draw", "vẽ"], ["游泳", "yóuyǒng", "bơi, bơi lội", "to swim", "bơi"], ["跑步", "pǎobù", "chạy bộ", "to run; jogging", ""], ["打电话", "dǎ diànhuà", "gọi điện thoại", "to make a phone call", "gọi điện"], ["上网", "shàngwǎng", "lên mạng, vào mạng", "to go online", ""], ["休息", "xiūxi", "nghỉ ngơi", "to rest", ""], ["健康", "jiànkāng", "sức khỏe, khỏe mạnh", "health; healthy", "khỏe mạnh"], ["医生", "yīshēng", "bác sĩ", "doctor", ""], ["护士", "hùshi", "y tá", "nurse", ""], ["警察", "jǐngchá", "cảnh sát", "police", ""], ["农民", "nóngmín", "nông dân", "farmer", ""], ["工人", "gōngrén", "công nhân", "worker", ""], ["商人", "shāngrén", "thương nhân, người buôn bán", "merchant", ""], ["洗手", "xǐ shǒu", "rửa tay", "", ""], ["火山", "huǒshān", "núi lửa", "", ""], ["着火", "zháohuǒ", "bắt lửa, cháy", "", ""], ["树木", "shùmù", "cây cối", "", ""], ["木头", "mùtou", "gỗ, khúc gỗ", "", ""], ["草地", "cǎodì", "bãi cỏ", "", ""], ["花草", "huācǎo", "hoa cỏ", "", ""], ["日出", "rìchū", "mặt trời mọc", "", ""], ["日子", "rìzi", "ngày tháng, cuộc sống", "", ""], ["明", "míng", "sáng", "", ""], ["一月", "yí yuè", "tháng một", "", ""], ["目标", "mùbiāo", "mục tiêu", "", ""], ["口水", "kǒushuǐ", "nước bọt", "", ""], ["门口", "ménkǒu", "cửa ra vào, trước cửa", "", ""], ["拍手", "pāishǒu", "vỗ tay", "", ""], ["足球", "zúqiú", "bóng đá", "", ""], ["人们", "rénmen", "mọi người", "", ""], ["家人", "jiārén", "người nhà", "", ""], ["休", "xiū", "nghỉ", "", ""], ["儿子", "érzi", "con trai", "", ""], ["女儿", "nǚ'ér", "con gái", "", ""], ["开心", "kāixīn", "vui vẻ", "", ""], ["忘", "wàng", "quên", "", ""], ["说话", "shuōhuà", "nói chuyện", "", ""], ["语言", "yǔyán", "ngôn ngữ", "", ""], ["安全", "ānquán", "an toàn", "", ""], ["过", "guò", "qua, đi qua", "", ""], ["远", "yuǎn", "xa", "", ""], ["这", "zhè", "này, đây", "", ""], ["土地", "tǔdì", "đất đai", "", ""], ["土豆", "tǔdòu", "khoai tây (miền Bắc TQ)", "", ""], ["在", "zài", "ở, đang", "", ""], ["舌头", "shétou", "cái lưỡi", "", ""], ["话", "huà", "lời nói", "", ""], ["耳朵", "ěrduo", "tai", "", ""], ["面子", "miànzi", "thể diện; mặt", "", ""], ["见面", "jiànmiàn", "gặp mặt", "", ""], ["首先", "shǒuxiān", "trước tiên", "", ""], ["首都", "shǒudū", "thủ đô", "", ""], ["身上", "shēnshang", "trên người", "", ""], ["明白", "míngbai", "hiểu rõ", "", ""], ["出去", "chūqù", "đi ra ngoài", "", ""], ["出现", "chūxiàn", "xuất hiện", "", ""], ["出门", "chūmén", "ra khỏi nhà", "", ""], ["入口", "rùkǒu", "lối vào", "", ""], ["进入", "jìnrù", "đi vào, bước vào", "", ""], ["回来", "huílái", "trở về", "", ""], ["原来", "yuánlái", "thì ra, vốn là", "", ""], ["去年", "qùnián", "năm ngoái", "", ""], ["回去", "huíqù", "trở về (đi về)", "", ""], ["自己", "zìjǐ", "tự mình", "", ""], ["来自", "láizì", "đến từ", "", ""], ["自然", "zìrán", "tự nhiên", "", ""], ["长大", "zhǎngdà", "lớn lên, trưởng thành", "", ""], ["很长", "hěn cháng", "rất dài", "", ""], ["高山", "gāoshān", "núi cao", "", ""], ["正在", "zhèngzài", "đang (làm gì)", "", ""], ["正好", "zhènghǎo", "vừa đúng, vừa hay", "", ""], ["是的", "shì de", "đúng vậy", "", ""], ["可是", "kěshì", "nhưng", "", ""], ["但是", "dànshì", "nhưng mà", "", ""], ["不是", "bú shì", "không phải", "", ""], ["有钱", "yǒu qián", "có tiền, giàu", "", ""], ["有名", "yǒumíng", "nổi tiếng", "", ""], ["多少", "duōshao", "bao nhiêu", "", ""], ["很多人", "hěn duō rén", "rất nhiều người", "", ""], ["天空", "tiānkōng", "bầu trời", "", ""], ["站立", "zhànlì", "đứng", "", ""], ["立刻", "lìkè", "ngay lập tức", "", ""], ["文化", "wénhuà", "văn hóa", "", ""], ["英文", "Yīngwén", "tiếng Anh", "", ""], ["用心", "yòngxīn", "dụng tâm, chăm chú", "", ""], ["有用", "yǒuyòng", "có ích", "", ""], ["不用", "búyòng", "không cần", "", ""], ["表示", "biǎoshì", "biểu thị, bày tỏ", "", ""], ["请示", "qǐngshì", "xin chỉ thị", "", ""], ["弓箭", "gōngjiàn", "cung tên", "", ""], ["张", "zhāng", "giương (cung); tờ", "", ""], ["页", "yè", "trang (giản thể của 頁)", "", ""], ["首页", "shǒuyè", "trang chủ", "", ""], ["欠钱", "qiàn qián", "nợ tiền, thiếu tiền", "", ""], ["哈欠", "hāqian", "cái ngáp", "", ""], ["田地", "tiándì", "ruộng đất", "", ""], ["水田", "shuǐtián", "ruộng nước", "", ""], ["大家", "dàjiā", "mọi người", "", ""], ["大学", "dàxué", "đại học", "", ""], ["小孩子", "xiǎo háizi", "trẻ nhỏ", "", ""], ["小时", "xiǎoshí", "giờ, tiếng đồng hồ", "", ""], ["小吃", "xiǎochī", "món ăn vặt", "", ""], ["一起", "yìqǐ", "cùng nhau", "", ""], ["第一", "dì-yī", "thứ nhất", "", ""], ["上山", "shàngshān", "lên núi", "", ""], ["山水", "shānshuǐ", "sơn thủy, phong cảnh", "", ""], ["石头", "shítou", "hòn đá", "", ""], ["宝石", "bǎoshí", "đá quý", "", ""], ["下雨", "xià yǔ", "mưa (trời mưa)", "", ""], ["雨天", "yǔtiān", "ngày mưa", "", ""], ["雨伞", "yǔsǎn", "ô, dù", "", ""], ["金子", "jīnzi", "vàng", "", ""], ["金色", "jīnsè", "màu vàng kim", "", ""], ["竹子", "zhúzi", "cây tre", "", ""], ["竹林", "zhúlín", "rừng tre", "", ""], ["小鸟", "xiǎoniǎo", "chim nhỏ", "", ""], ["金鱼", "jīnyú", "cá vàng", "", ""], ["钓鱼", "diàoyú", "câu cá", "", ""], ["虫子", "chóngzi", "sâu bọ, côn trùng", "", ""], ["毛毛虫", "máomaochóng", "sâu bướm", "", ""], ["马上", "mǎshàng", "ngay lập tức", "", ""], ["骑马", "qí mǎ", "cưỡi ngựa", "", ""], ["水牛", "shuǐniú", "con trâu", "", ""], ["牛肉", "niúròu", "thịt bò", "", ""], ["羊肉", "yángròu", "thịt dê/cừu", "", ""], ["山羊", "shānyáng", "dê núi", "", ""], ["开门", "kāimén", "mở cửa", "", ""], ["户", "hù", "hộ, nhà (giản thể của 戶)", "", ""], ["窗户", "chuānghu", "cửa sổ", "", ""], ["刀子", "dāozi", "con dao", "", ""], ["剪刀", "jiǎndāo", "cái kéo", "", ""], ["力气", "lìqi", "sức lực", "", ""], ["努力", "nǔlì", "nỗ lực, cố gắng", "", ""], ["加", "jiā", "thêm", "", ""], ["见", "jiàn", "thấy (giản thể của 見)", "", ""], ["看见", "kànjiàn", "nhìn thấy", "", ""], ["贝", "bèi", "vỏ sò (giản thể của 貝)", "", ""], ["宝贝", "bǎobèi", "bảo bối, cục cưng", "", ""], ["贵", "guì", "đắt, quý", "", ""], ["汽车", "qìchē", "ô tô", "", ""], ["大衣", "dàyī", "áo khoác dài", "", ""], ["穿衣", "chuān yī", "mặc áo", "", ""], ["食物", "shíwù", "thức ăn", "", ""], ["食堂", "shítáng", "nhà ăn, căng tin", "", ""], ["饭", "fàn", "cơm", "", ""], ["小舟", "xiǎozhōu", "thuyền nhỏ", "", ""], ["皮革", "pígé", "da thuộc", "", ""], ["革命", "gémìng", "cách mạng", "", ""], ["系", "xì", "hệ, buộc (giản thể liên quan 糸)", "", ""], ["关系", "guānxi", "quan hệ", "", ""], ["丝", "sī", "tơ (giản thể của 絲)", "", ""], ["丝绸", "sīchóu", "lụa tơ tằm", "", ""], ["禾苗", "hémiáo", "mạ, cây lúa non", "", ""], ["秋", "qiū", "mùa thu", "", ""], ["大米", "dàmǐ", "gạo", "", ""], ["小米", "xiǎomǐ", "hạt kê; (tên hãng) Xiaomi", "", ""], ["麦", "mài", "lúa mạch (giản thể của 麥)", "", ""], ["小麦", "xiǎomài", "lúa mì", "", ""], ["黄瓜", "huángguā", "dưa chuột", "", ""], ["麻花", "máhuā", "bánh quẩy xoắn", "", ""], ["麻烦", "máfan", "phiền phức, rắc rối", "", ""], ["云", "yún", "mây (giản thể của 雲)", "", ""], ["白云", "báiyún", "mây trắng", "", ""], ["多云", "duōyún", "nhiều mây", "", ""], ["大风", "dàfēng", "gió lớn", "", ""], ["风景", "fēngjǐng", "phong cảnh", "", ""], ["黄", "huáng", "vàng (giản thể của 黃)", "", ""], ["王国", "wángguó", "vương quốc", "", ""], ["国王", "guówáng", "quốc vương", "", ""], ["玉石", "yùshí", "ngọc thạch", "", ""], ["玉米", "yùmǐ", "ngô, bắp", "", ""], ["生气", "shēngqì", "tức giận", "", ""], ["空气", "kōngqì", "không khí", "", ""], ["人士", "rénshì", "nhân sĩ, người (trang trọng)", "", ""], ["齿", "chǐ", "răng (giản thể của 齒)", "", ""], ["牙齿", "yáchǐ", "răng", "", ""], ["刷牙", "shuāyá", "đánh răng", "", ""], ["干活", "gànhuó", "làm việc", "", ""], ["饼干", "bǐnggān", "bánh quy (khô)", "", ""], ["十分", "shífēn", "rất, vô cùng (mười phần)", "", ""], ["十月", "shíyuè", "tháng mười", "", ""], ["左右", "zuǒyòu", "khoảng, tầm; trái phải", "", ""], ["左手", "zuǒshǒu", "tay trái", "", ""], ["青菜", "qīngcài", "rau xanh", "", ""], ["青年", "qīngnián", "thanh niên", "", ""], ["韦", "wéi", "da thuộc (giản thể của 韋); họ Vi", "", ""], ["穴位", "xuéwèi", "huyệt vị (châm cứu)", "", ""], ["洞穴", "dòngxué", "hang động", "", ""], ["毛巾", "máojīn", "khăn mặt", "", ""], ["围巾", "wéijīn", "khăn quàng", "", ""], ["地方", "dìfang", "địa phương, nơi chốn", "", ""], ["方向", "fāngxiàng", "phương hướng", "", ""], ["方法", "fāngfǎ", "phương pháp", "", ""], ["鬼", "guǐ", "ma quỷ", "", ""], ["魔鬼", "móguǐ", "ma quỷ, ác quỷ", "", ""], ["广", "guǎng", "rộng (giản thể của 廣)", "", ""], ["广告", "guǎnggào", "quảng cáo", "", ""], ["工厂", "gōngchǎng", "nhà máy", "", ""], ["厂", "chǎng", "xưởng, nhà máy", "", ""], ["天黑", "tiān hēi", "trời tối", "", ""], ["赤道", "chìdào", "xích đạo", "", ""], ["赤字", "chìzì", "thâm hụt (số đỏ)", "", ""], ["丄", "shàng", "ở trên", "", ""], ["示", "shì", "thần, hiện ra", "", ""], ["王", "wáng", "vua", "", ""], ["玉", "yù", "ngọc", "", ""], ["玨", "jué", "hai viên ngọc", "", ""], ["气", "qì", "hơi, khí", "", ""], ["士", "shì", "kẻ sĩ, người có học", "", ""], ["丨", "gǔn", "nét sổ", "", ""], ["屮", "chè", "cây non mới mọc", "", ""], ["艸", "cǎo", "cỏ", "", ""], ["蓐", "rù", "nệm rơm, chiếu", "", ""], ["茻", "mǎng", "cỏ rậm, bụi cỏ", "", ""], ["釆", "biàn", "phân biệt", "", ""], ["半", "bàn", "một nửa", "", ""], ["牦", "máo", "bò lông dài (bò Tây Tạng)", "", ""], ["告", "gào", "bảo, báo cho biết", "", ""], ["口", "kǒu", "cái miệng", "", ""], ["凵", "kǎn", "cái miệng há, vật đựng", "", ""], ["吅", "xuān", "la hét, ồn ào", "", ""], ["止", "zhǐ", "dừng lại, bàn chân", "", ""], ["癶", "bō", "dáng đi, bước chân", "", ""], ["步", "bù", "bước đi", "", ""], ["此", "cǐ", "này, đây", "", ""], ["正", "zhèng", "ngay thẳng, đúng", "", ""], ["辵", "chuò", "đi, bước", "", ""], ["彳", "chì", "bước chân trái", "", ""], ["廴", "yǐn", "bước dài, đi xa", "", ""], ["㢟", "chǎn", "đi chậm, đi lại", "", ""], ["行", "xíng", "đi, đường", "", ""], ["牙", "yá", "răng nanh", "", ""], ["足", "zú", "bàn chân", "", ""], ["疋", "shū", "bàn chân; tấm vải", "", ""], ["品", "pǐn", "phẩm vật, phẩm cấp", "", ""], ["龠", "yuè", "ống sáo, ống thổi", "", ""], ["册", "cè", "sách, quyển", "", ""], ["㗊", "léi", "tiếng ồn ào", "", ""], ["舌", "shé", "lưỡi", "", ""], ["干", "gān", "cái khiên; can dự", "", ""], ["𧮫", "jué", "tiếng nói", "", ""], ["只", "zhǐ", "chỉ, duy", "", ""], ["㕯", "nè", "nói lắp, nói chậm", "", ""], ["句", "jù", "câu", "", ""], ["𠃚", "jiū", "vướng mắc, rối", "", ""], ["古", "gǔ", "xưa, cổ", "", ""], ["卅", "sà", "ba mươi", "", ""], ["言", "yán", "lời nói", "", ""], ["誩", "jìng", "tranh cãi, kiện tụng", "", ""], ["音", "yīn", "âm thanh", "", ""], ["䇂", "qiān", "nói nhiều", "", ""], ["丵", "zhuó", "cỏ rậm; tụ họp", "", ""], ["菐", "pú", "cỏ rậm", "", ""], ["𠬞", "gǒng", "chắp tay", "", ""], ["𠬜", "pān", "nâng, đỡ", "", ""], ["共", "gòng", "cùng nhau", "", ""], ["异", "yì", "khác nhau", "", ""], ["舁", "yú", "nâng lên, khiêng", "", ""], ["𦥑", "jū", "hai tay nâng", "", ""], ["䢅", "chén", "sáng sớm", "", ""], ["爨", "cuàn", "nấu ăn, bếp", "", ""], ["革", "gé", "da thuộc", "", ""], ["鬲", "lì", "nồi ba chân", "", ""], ["䰜", "lì", "nồi nấu", "", ""], ["爪", "zhǎo", "móng vuốt", "", ""], ["丮", "jǐ", "nắm, cầm", "", ""], ["斗", "dòu", "đánh nhau, tranh đấu", "", ""], ["又", "yòu", "lại, tay phải", "", ""], ["𠂇", "zuǒ", "tay trái", "", ""], ["史", "shǐ", "sử sách, quan sử", "", ""], ["支", "zhī", "cành, chi", "", ""], ["𦘒", "niè", "cầm, nắm chặt", "", ""], ["聿", "yù", "cây bút", "", ""], ["画", "huà", "vẽ, tranh", "", ""], ["隶", "lì", "đầy tớ, lệ thuộc", "", ""], ["臤", "qiān", "chắc chắn, khéo", "", ""], ["臣", "chén", "bầy tôi", "", ""], ["殳", "shū", "cái giáo, binh khí", "", ""], ["杀", "shā", "giết", "", ""], ["𠘧", "shū", "cầm, nắm", "", ""], ["寸", "cùn", "tấc, gang tay", "", ""], ["皮", "pí", "da", "", ""], ["㼱", "ruǎn", "đồ gốm mềm", "", ""], ["攴", "pū", "đánh, gõ", "", ""], ["教", "jiào", "dạy bảo", "", ""], ["卜", "bǔ", "bói toán", "", ""], ["用", "yòng", "dùng", "", ""], ["爻", "yáo", "hào quẻ", "", ""], ["㸚", "lǐ", "đi, bước", "", ""], ["𡕥", "xuè", "máu", "", ""], ["目", "mù", "con mắt", "", ""], ["䀠", "jù", "nhìn, ngó", "", ""], ["眉", "méi", "lông mày", "", ""], ["盾", "dùn", "cái khiên", "", ""], ["自", "zì", "tự mình, mũi", "", ""], ["𪞶", "zì", "mũi", "", ""], ["鼻", "bí", "cái mũi", "", ""], ["皕", "bì", "hai trăm", "", ""], ["习", "xí", "học tập, luyện tập", "", ""], ["羽", "yǔ", "lông vũ", "", ""], ["隹", "zhuī", "chim", "", ""], ["奞", "xùn", "chim bay", "", ""], ["雈", "guān", "chim cú", "", ""], ["𦫳", "guǎ", "chim sẻ", "", ""], ["𥄕", "mò", "chim", "", ""], ["羴", "shān", "mùi hôi của dê", "", ""], ["瞿", "qú", "chim ưng; nhìn", "", ""], ["雔", "chóu", "chim đôi, chim cặp", "", ""], ["雥", "zá", "chim tụ họp", "", ""], ["乌", "wū", "con quạ", "", ""], ["𠦒", "bān", "chim", "", ""], ["冓", "gòu", "gặp gỡ, giao nhau", "", ""], ["幺", "yāo", "nhỏ, bé", "", ""], ["𢆶", "yōu", "sợi tơ nhỏ", "", ""], ["叀", "zhuān", "chuyên nhất", "", ""], ["玄", "xuán", "đen huyền, sâu xa", "", ""], ["予", "yǔ", "cho, ta", "", ""], ["放", "fàng", "thả ra, phóng", "", ""], ["𠬪", "biào", "dây, thừng", "", ""], ["𣦼", "cán", "dây thừng", "", ""], ["歺", "è", "xương, xác chết", "", ""], ["死", "sǐ", "chết", "", ""], ["冎", "guǎ", "xương", "", ""], ["骨", "gǔ", "xương", "", ""], ["筋", "jīn", "gân", "", ""], ["刀", "dāo", "con dao", "", ""], ["刃", "rèn", "lưỡi dao", "", ""], ["㓞", "qià", "khắc, cắt", "", ""], ["丯", "jiè", "cái chày", "", ""], ["耒", "lěi", "cái cày", "", ""], ["角", "jiǎo", "sừng", "", ""], ["竹", "zhú", "cây tre", "", ""], ["箕", "jī", "cái nia, cái sàng", "", ""], ["丌", "jī", "cái giá, cái kệ", "", ""], ["左", "zuǒ", "bên trái", "", ""], ["工", "gōng", "thợ, công việc", "", ""], ["㠭", "zhǎn", "trương ra", "", ""], ["巫", "wū", "thầy cúng, phù thủy", "", ""], ["甘", "gān", "ngọt", "", ""], ["曰", "yuē", "nói, rằng", "", ""], ["乃", "nǎi", "là, chính là", "", ""], ["丂", "kǎo", "thở, hơi thở", "", ""], ["可", "kě", "có thể", "", ""], ["兮", "xī", "thán từ (ơi, à)", "", ""], ["号", "hào", "hiệu lệnh, gọi", "", ""], ["亏", "yú", "thiếu, hụt", "", ""], ["旨", "zhǐ", "ý chỉ, ngon", "", ""], ["喜", "xǐ", "vui mừng", "", ""], ["壴", "zhù", "trống", "", ""], ["鼓", "gǔ", "cái trống", "", ""], ["岂", "qǐ", "há, lẽ nào", "", ""], ["豆", "dòu", "đậu; đồ đựng", "", ""], ["豊", "lǐ", "lễ vật, đầy đủ", "", ""], ["丰", "fēng", "đầy đủ, phong phú", "", ""], ["䖒", "xī", "con hổ", "", ""], ["虍", "hū", "vằn hổ", "", ""], ["虎", "hǔ", "con hổ", "", ""], ["虤", "yán", "con hổ", "", ""], ["皿", "mǐn", "cái bát, đồ đựng", "", ""], ["𠙴", "qū", "đi, rời", "", ""], ["血", "xuè", "máu", "", ""], ["丶", "zhǔ", "chấm, điểm", "", ""], ["丹", "dān", "đỏ son", "", ""], ["青", "qīng", "xanh", "", ""], ["井", "jǐng", "cái giếng", "", ""], ["皀", "jí", "cốc, đồ đựng thức ăn", "", ""], ["鬯", "chàng", "rượu thơm cúng tế", "", ""], ["食", "shí", "ăn, thức ăn", "", ""], ["亼", "jí", "tụ họp", "", ""], ["会", "huì", "họp, gặp gỡ", "", ""], ["仓", "cāng", "kho thóc", "", ""], ["入", "rù", "vào", "", ""], ["缶", "fǒu", "bình sành, vò", "", ""], ["矢", "shǐ", "mũi tên", "", ""], ["冂", "jiōng", "vùng biên, bao quanh", "", ""], ["京", "jīng", "kinh đô", "", ""], ["亯", "xiǎng", "hưởng, cúng tế", "", ""], ["㫗", "hòu", "dày, hậu", "", ""], ["畗", "dá", "đầy, sung túc", "", ""], ["㐭", "lǐn", "kho thóc", "", ""], ["啬", "sè", "keo kiệt, dè sẻn", "", ""], ["夊", "suī", "đi chậm", "", ""], ["舛", "chuǎn", "trái ngược, lộn xộn", "", ""], ["舜", "shùn", "vua Thuấn", "", ""], ["弟", "dì", "em trai", "", ""], ["夂", "zhǐ", "đi, đến", "", ""], ["久", "jiǔ", "lâu dài", "", ""], ["桀", "jié", "kiệt, bạo ngược", "", ""], ["木", "mù", "cây, gỗ", "", ""], ["东", "dōng", "phía đông", "", ""], ["林", "lín", "rừng", "", ""], ["才", "cái", "tài năng; mới", "", ""], ["叒", "ruò", "cây dâu (hai cây)", "", ""], ["之", "zhī", "đi; của", "", ""], ["帀", "zā", "quanh, vòng", "", ""], ["出", "chū", "ra, xuất", "", ""], ["𣎵", "bèi", "cây mọc", "", ""], ["生", "shēng", "sinh ra, sống", "", ""], ["乇", "tuō", "cỏ; nhờ", "", ""], ["𠂹", "chuí", "hoa rủ xuống", "", ""], ["𠌶", "huā", "hoa", "", ""], ["华", "huá", "hoa; rực rỡ", "", ""], ["𥝌", "xī", "cây cong, cây còi", "", ""], ["稽", "jī", "khảo sát, tra xét", "", ""], ["巢", "cháo", "tổ chim", "", ""], ["桼", "qī", "cây sơn", "", ""], ["束", "shù", "bó, buộc", "", ""], ["㯻", "náng", "cái túi, bao", "", ""], ["囗", "wéi", "vây quanh, bao vây", "", ""], ["员", "yuán", "viên chức; tròn", "", ""], ["邑", "yì", "thành ấp, làng", "", ""], ["𨛜", "xiàng", "ngõ, hẻm", "", ""], ["旦", "dàn", "buổi sáng", "", ""], ["倝", "gàn", "sáng sớm", "", ""], ["㫃", "yǎn", "cờ bay", "", ""], ["冥", "míng", "tối tăm, u ám", "", ""], ["晶", "jīng", "trong suốt, sáng", "", ""], ["朙", "míng", "sáng", "", ""], ["囧", "jiǒng", "sáng sủa", "", ""], ["夕", "xī", "buổi chiều, hoàng hôn", "", ""], ["毌", "guàn", "xâu chuỗi", "", ""], ["𢎘", "hàn", "nụ hoa", "", ""], ["𠧪", "yǒu", "bình rượu cổ", "", ""], ["齐", "qí", "đều, ngay ngắn", "", ""], ["朿", "cì", "gai, đâm", "", ""], ["片", "piàn", "mảnh, tấm", "", ""], ["鼎", "dǐng", "cái đỉnh, vạc", "", ""], ["克", "kè", "khắc phục, thắng", "", ""], ["录", "lù", "khắc, chạm", "", ""], ["禾", "hé", "lúa", "", ""], ["秝", "lì", "lúa thưa", "", ""], ["黍", "shǔ", "cây kê, lúa nếp", "", ""], ["香", "xiāng", "thơm", "", ""], ["米", "mǐ", "gạo", "", ""], ["毇", "huǐ", "gạo giã nát", "", ""], ["臼", "jiù", "cái cối", "", ""], ["凶", "xiōng", "hung dữ, xấu", "", ""], ["朩", "pìn", "cây", "", ""], ["𣏟", "pài", "cây gai (ramie)", "", ""], ["麻", "má", "cây gai, cây đay", "", ""], ["尗", "shū", "đậu", "", ""], ["耑", "duān", "đầu, ngọn", "", ""], ["韭", "jiǔ", "cây hẹ", "", ""], ["瓜", "guā", "quả dưa", "", ""], ["瓠", "hù", "quả bầu", "", ""], ["宀", "mián", "mái nhà", "", ""], ["宫", "gōng", "cung điện", "", ""], ["吕", "lǚ", "xương sống; âm luật", "", ""], ["穴", "xué", "hang, lỗ", "", ""], ["㝱", "mèng", "mơ, giấc mộng", "", ""], ["疒", "nè", "bệnh tật", "", ""], ["冖", "mì", "che phủ", "", ""], ["𠔼", "mào", "che, đậy", "", ""], ["冃", "mào", "cái mũ", "", ""], ["㒳", "liǎng", "hai, cặp", "", ""], ["网", "wǎng", "cái lưới", "", ""], ["襾", "yà", "che phủ", "", ""], ["巾", "jīn", "khăn", "", ""], ["巿", "fú", "chợ", "", ""], ["帛", "bó", "vải lụa", "", ""], ["白", "bái", "trắng", "", ""], ["㡀", "bì", "vải, áo", "", ""], ["黹", "zhǐ", "thêu", "", ""], ["𠤎", "huà", "biến hóa", "", ""], ["匕", "bǐ", "cái thìa", "", ""], ["从", "cóng", "theo, từ", "", ""], ["比", "bǐ", "so sánh, gần", "", ""], ["北", "běi", "phía bắc", "", ""], ["丘", "qiū", "gò đất, đồi", "", ""], ["㐺", "zhòng", "nhiều người", "", ""], ["𡈼", "tǐng", "ngay thẳng", "", ""], ["重", "zhòng", "nặng, quan trọng", "", ""], ["卧", "wò", "nằm", "", ""], ["身", "shēn", "thân thể", "", ""], ["㐆", "yǐn", "quay mình", "", ""], ["衣", "yī", "áo quần", "", ""], ["裘", "qiú", "áo lông", "", ""], ["老", "lǎo", "già", "", ""], ["毛", "máo", "lông", "", ""], ["毳", "cuì", "lông tơ", "", ""], ["尸", "shī", "xác chết; bày ra", "", ""], ["尺", "chǐ", "thước", "", ""], ["尾", "wěi", "đuôi", "", ""], ["履", "lǚ", "giày dép", "", ""], ["舟", "zhōu", "thuyền", "", ""], ["方", "fāng", "vuông, phương", "", ""], ["儿", "rén", "người", "", ""], ["兄", "xiōng", "anh trai", "", ""], ["兂", "zān", "cái trâm", "", ""], ["皃", "mào", "mặt, vẻ", "", ""], ["𠑹", "gǔ", "che, đậy", "", ""], ["先", "xiān", "trước, đầu tiên", "", ""], ["秃", "tū", "hói đầu", "", ""], ["覞", "yào", "nhìn, ngó", "", ""], ["欠", "qiàn", "thiếu, ngáp", "", ""], ["㱃", "yǐn", "uống", "", ""], ["㳄", "xián", "nước dãi", "", ""], ["旡", "jì", "nghẹn, tắc", "", ""], ["𦣻", "shǒu", "cái đầu", "", ""], ["面", "miàn", "mặt", "", ""], ["丏", "miǎn", "che, giấu", "", ""], ["首", "shǒu", "cái đầu", "", ""], ["𥄉", "jiāo", "đầu", "", ""], ["须", "xū", "râu, cần phải", "", ""], ["彡", "shān", "lông dài, râu", "", ""], ["彣", "wén", "văn vẻ", "", ""], ["文", "wén", "văn, chữ", "", ""], ["髟", "biāo", "tóc dài", "", ""], ["后", "hòu", "vua, sau", "", ""], ["司", "sī", "cai quản", "", ""], ["卮", "zhī", "chén rượu", "", ""], ["卩", "jié", "con dấu", "", ""], ["印", "yìn", "con dấu", "", ""], ["色", "sè", "màu sắc", "", ""], ["𠨍", "qīng", "màu xanh", "", ""], ["辟", "bì", "vua, tránh", "", ""], ["勹", "bāo", "bao bọc", "", ""], ["包", "bāo", "bao bọc, gói", "", ""], ["茍", "jì", "cẩu thả", "", ""], ["甶", "fú", "đầu quỷ", "", ""], ["厶", "sī", "riêng tư", "", ""], ["嵬", "wéi", "núi cao", "", ""], ["屾", "shēn", "hai ngọn núi", "", ""], ["屵", "àn", "núi cao", "", ""], ["丸", "wán", "viên tròn", "", ""], ["危", "wēi", "nguy hiểm", "", ""], ["石", "shí", "đá", "", ""], ["勿", "wù", "đừng, chớ", "", ""], ["冄", "rǎn", "yếu ớt", "", ""], ["而", "ér", "mà, và", "", ""], ["豕", "shǐ", "con lợn", "", ""], ["㣇", "yì", "thú lông dài, lợn", "", ""], ["彑", "jì", "đầu lợn", "", ""], ["豚", "tún", "lợn con", "", ""], ["豸", "zhì", "thú dữ", "", ""], ["𤉡", "sì", "tê giác cái, trâu rừng", "", ""], ["易", "yì", "thay đổi, dễ", "", ""], ["象", "xiàng", "con voi", "", ""], ["𢊁", "zhì", "ngựa", "", ""], ["鹿", "lù", "con hươu", "", ""], ["麤", "cū", "thô ráp", "", ""], ["㲋", "chuò", "thú lớn giống thỏ", "", ""], ["兔", "tù", "con thỏ", "", ""], ["萈", "huán", "con dê núi", "", ""], ["犬", "quǎn", "con chó", "", ""], ["㹜", "yín", "chó cắn", "", ""], ["鼠", "shǔ", "con chuột", "", ""], ["能", "néng", "tài năng; con gấu", "", ""], ["熊", "xióng", "con gấu", "", ""], ["火", "huǒ", "lửa", "", ""], ["炎", "yán", "bốc cháy", "", ""], ["黑", "hēi", "đen", "", ""], ["囱", "cōng", "ống khói", "", ""], ["焱", "yàn", "lửa cháy mạnh", "", ""], ["炙", "zhì", "nướng", "", ""], ["赤", "chì", "đỏ", "", ""], ["亦", "yì", "cũng", "", ""], ["夨", "cè", "nghiêng", "", ""], ["夭", "yāo", "non trẻ, chết yểu", "", ""], ["交", "jiāo", "giao nhau", "", ""], ["尣", "wāng", "chân què", "", ""], ["壶", "hú", "cái bình, ấm", "", ""], ["壹", "yī", "số một", "", ""], ["幸", "xìng", "may mắn", "", ""], ["奢", "shē", "xa xỉ", "", ""], ["亢", "kàng", "cao, kiêu", "", ""], ["夲", "tǎo", "đi nhanh", "", ""], ["夰", "gǎo", "thả lỏng", "", ""], ["亣", "dà", "lớn", "", ""], ["夫", "fū", "người đàn ông", "", ""], ["立", "lì", "đứng", "", ""], ["竝", "bìng", "cùng nhau, song song", "", ""], ["囟", "xìn", "thóp đầu trẻ", "", ""], ["思", "sī", "suy nghĩ", "", ""], ["惢", "suǒ", "nghi ngờ", "", ""], ["沝", "zhuǐ", "hai dòng nước", "", ""], ["濒", "bīn", "bờ nước", "", ""], ["𡿨", "quǎn", "rãnh nhỏ giữa ruộng", "", ""], ["巜", "kuài", "dòng nước", "", ""], ["川", "chuān", "sông", "", ""], ["泉", "quán", "suối", "", ""], ["灥", "xún", "ba dòng nước", "", ""], ["永", "yǒng", "lâu dài, dòng nước dài", "", ""], ["𠂢", "pài", "sông rẽ nhánh", "", ""], ["谷", "gǔ", "thung lũng", "", ""], ["仌", "bīng", "nước đá", "", ""], ["𩺰", "yú", "hai con cá; cá lớn", "", ""], ["燕", "yàn", "chim én", "", ""], ["龙", "lóng", "con rồng", "", ""], ["飞", "fēi", "bay", "", ""], ["非", "fēi", "không phải, sai", "", ""], ["卂", "xùn", "bay nhanh", "", ""], ["𠃉", "yǐ", "chim én", "", ""], ["至", "zhì", "đến, tới", "", ""], ["西", "xī", "phía tây", "", ""], ["卤", "lǔ", "đất mặn", "", ""], ["盐", "yán", "muối", "", ""], ["耳", "ěr", "tai", "", ""], ["𦣞", "yí", "cái cằm", "", ""], ["女", "nǚ", "phụ nữ", "", ""], ["毋", "wú", "đừng, chớ", "", ""], ["民", "mín", "dân chúng", "", ""], ["丿", "piě", "nét phẩy", "", ""], ["𠂆", "yì", "kéo, lôi", "", ""], ["乁", "yí", "di chuyển", "", ""], ["氏", "shì", "họ, dòng họ", "", ""], ["氐", "dī", "gốc, rễ", "", ""], ["戈", "gē", "cái giáo", "", ""], ["戉", "yuè", "cái rìu", "", ""], ["亅", "jué", "nét móc", "", ""], ["珡", "qín", "đàn cầm", "", ""], ["乚", "yǐn", "nét móc", "", ""], ["亡", "wáng", "mất, chết", "", ""], ["匸", "xì", "che giấu", "", ""], ["匚", "fāng", "đồ đựng", "", ""], ["曲", "qū", "cong, khúc", "", ""], ["甾", "zī", "đồ đựng", "", ""], ["瓦", "wǎ", "ngói", "", ""], ["弓", "gōng", "cái cung", "", ""], ["弜", "jiàng", "cung mạnh", "", ""], ["弦", "xián", "dây cung", "", ""], ["糸", "mì", "tơ", "", ""], ["素", "sù", "trắng tinh, nguyên chất", "", ""], ["率", "shuài", "dẫn đầu, tỉ lệ", "", ""], ["虫", "huǐ", "sâu bọ", "", ""], ["䖵", "kūn", "sâu bọ", "", ""], ["它", "tā", "nó, con rắn", "", ""], ["龟", "guī", "con rùa", "", ""], ["黾", "měng", "con ếch", "", ""], ["卵", "luǎn", "trứng", "", ""], ["土", "tǔ", "đất", "", ""], ["垚", "yáo", "đất cao", "", ""], ["堇", "jǐn", "cây rau; đất sét", "", ""], ["里", "lǐ", "làng, dặm", "", ""], ["田", "tián", "ruộng", "", ""], ["畕", "jiāng", "ruộng", "", ""], ["男", "nán", "đàn ông", "", ""], ["力", "lì", "sức mạnh", "", ""], ["劦", "xié", "hợp sức", "", ""], ["金", "jīn", "vàng, kim loại", "", ""], ["幵", "jiān", "bằng phẳng", "", ""], ["勺", "sháo", "cái muỗng", "", ""], ["几", "jī", "cái bàn nhỏ", "", ""], ["且", "qiě", "vả lại, cái thớt", "", ""], ["斤", "jīn", "cái rìu; cân", "", ""], ["矛", "máo", "cái mâu", "", ""], ["𠂤", "duī", "chất đống", "", ""], ["𨸏", "fù", "gò đất", "", ""], ["厽", "lěi", "chất đống", "", ""], ["宁", "zhù", "cất chứa", "", ""], ["叕", "zhuó", "đan, bện", "", ""], ["亚", "yà", "thứ hai, á", "", ""], ["禸", "róu", "dấu chân thú", "", ""], ["嘼", "chù", "súc vật", "", ""], ["甲", "jiǎ", "giáp (can đầu tiên)", "", ""], ["乙", "yǐ", "ất (can thứ hai)", "", ""], ["丙", "bǐng", "bính (can thứ ba)", "", ""], ["丁", "dīng", "đinh (can thứ tư)", "", ""], ["戊", "wù", "mậu (can thứ năm)", "", ""], ["己", "jǐ", "kỷ (can thứ sáu)", "", ""], ["巴", "bā", "rắn; mong mỏi", "", ""], ["庚", "gēng", "canh (can thứ bảy)", "", ""], ["辛", "xīn", "tân (can thứ tám); cay", "", ""], ["辡", "biàn", "tranh cãi", "", ""], ["壬", "rén", "nhâm (can thứ chín)", "", ""], ["癸", "guǐ", "quý (can thứ mười)", "", ""], ["子", "zǐ", "con, con trai", "", ""], ["了", "liǎo", "xong, hết", "", ""], ["孨", "zhuǎn", "sinh đôi ba", "", ""], ["𠫓", "yù", "sinh đẻ, nuôi dưỡng", "", ""], ["丑", "chǒu", "sửu (chi thứ hai)", "", ""], ["寅", "yín", "dần (chi thứ ba)", "", ""], ["卯", "mǎo", "mão (chi thứ tư)", "", ""], ["辰", "chén", "thần (chi thứ năm)", "", ""], ["巳", "sì", "tị (chi thứ sáu)", "", ""], ["午", "wǔ", "ngọ (chi thứ bảy)", "", ""], ["未", "wèi", "mùi (chi thứ tám)", "", ""], ["申", "shēn", "thân (chi thứ chín)", "", ""], ["酉", "yǒu", "dậu (chi thứ mười)", "", ""], ["酋", "qiú", "thủ lĩnh", "", ""], ["戌", "xū", "tuất (chi thứ mười một)", "", ""], ["亥", "hài", "hợi (chi thứ mười hai)", "", ""]];
// Duyệt theo CODE POINT: bảng OpenCC có ký tự ngoài BMP (surrogate
// pair) — cắt theo code unit sẽ lệch cặp và mất các cặp phía sau.
const ST_MAP = new Map();
{
  const chars = [...OPENCC_ST];
  for (let i = 0; i + 1 < chars.length; i += 2) ST_MAP.set(chars[i], chars[i + 1]);
}
const TS_MAP = new Map();
{
  const chars = [...OPENCC_TS];
  for (let i = 0; i + 1 < chars.length; i += 2) TS_MAP.set(chars[i], chars[i + 1]);
}
function convertChars(text, map) {
  let out = "";
  for (const ch of String(text ?? "")) out += map.get(ch) ?? ch;
  return out;
}
const toTraditionalLocal = (text) => convertChars(text, ST_MAP);
const toSimplifiedLocal = (text) => convertChars(text, TS_MAP);
/** Chuẩn hoá tiếng Việt để khớp không dấu: lễ phép -> le phep, đường -> duong. */
function normVi(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function normPinyin(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ü/g, "u")
    .replace(/[^a-z0-9]/g, "");
}
const COMMON_INDEX = COMMON_ENTRIES.map(([h, p, v, e, aliases], idx) => {
  const keys = new Set();
  for (const seg of v.split(/[,;/]/)) {
    const k = normVi(seg.replace(/\([^)]*\)/g, ""));
    if (k) keys.add(k);
  }
  for (const a of aliases.split("|")) {
    const k = normVi(a);
    if (k) keys.add(k);
  }
  const keysRaw = new Set();
  for (const seg of v.split(/[,;/]/)) {
    const k = seg.replace(/\([^)]*\)/g, "").trim().toLowerCase();
    if (k) keysRaw.add(k);
  }
  for (const a of aliases.split("|")) {
    const k = a.trim().toLowerCase();
    if (k) keysRaw.add(k);
  }
  return { h, p, v, e, idx, keys: [...keys], keysRaw: [...keysRaw], pinyinKey: normPinyin(p) };
});
const COMMON_BY_HANZI = new Map(COMMON_INDEX.map((c) => [c.h, c]));
function commonToDict(c) {
  return { hanzi: c.h, simplified: c.h, pinyin: c.p, vietnamese: c.v, english: c.e, pos: "" };
}
/** Khớp CHÍNH XÁC tại chỗ: chữ Hán (giản/phồn), tiếng Việt (có/không
 *  dấu), pinyin không dấu, hoặc gloss tiếng Anh. */
function localExact(query) {
  const q = String(query ?? "").trim();
  if (!q) return null;
  if (HAS_HAN.test(q)) {
    return COMMON_BY_HANZI.get(toSimplifiedLocal(q)) ?? COMMON_BY_HANZI.get(q) ?? null;
  }
  const nq = normVi(q);
  if (nq) {
    const byVi = COMMON_INDEX.find((c) => c.keys.includes(nq));
    if (byVi) return byVi;
  }
  const np = normPinyin(q);
  if (np.length >= 2) {
    const byPinyin = COMMON_INDEX.find((c) => c.pinyinKey === np);
    if (byPinyin) return byPinyin;
  }
  const eq = q.toLowerCase();
  return COMMON_INDEX.find((c) => c.e && c.e.toLowerCase() === eq) ?? null;
}
/** Gợi ý/khớp một phần tại chỗ, xếp theo độ khớp rồi thứ tự thường gặp. */
function localMatches(query, limit = 8) {
  const q = String(query ?? "").trim();
  if (!q) return [];
  const scored = [];
  if (HAS_HAN.test(q)) {
    const simp = toSimplifiedLocal(q);
    for (const c of COMMON_INDEX) {
      if (c.h === simp) scored.push([0, c]);
      else if (c.h.startsWith(simp)) scored.push([1, c]);
      else if (c.h.includes(simp)) scored.push([2, c]);
    }
  } else {
    const nq = normVi(q);
    const np = normPinyin(q);
    const rq = q.toLowerCase();
    if (!nq && !np) return [];
    for (const c of COMMON_INDEX) {
      // Khớp đúng dấu xếp trên khớp không dấu: gõ "lễ" thì lễ phép/lễ
      // hội đứng trước lên mạng (cùng chuẩn hoá "le...").
      let score = -1;
      const better = (v) => { score = score === -1 ? v : Math.min(score, v); };
      for (const k of c.keysRaw) {
        if (k === rq) { score = 0; break; }
        if (k.startsWith(rq)) better(1);
        else if (k.includes(" " + rq)) better(2);
      }
      if (score !== 0) {
        for (const k of c.keys) {
          if (k === nq) { score = 0; break; }
          if (nq && k.startsWith(nq)) better(3);
          else if (nq && k.includes(" " + nq)) better(4);
        }
      }
      if (score === -1 && np.length >= 1 && c.pinyinKey.startsWith(np)) score = 5;
      if (score !== -1) scored.push([score, c]);
    }
  }
  scored.sort((a, b) => a[0] - b[0] || a[1].idx - b[1].idx);
  return scored.slice(0, limit).map(([, c]) => c);
}
/** Mục chính tại chỗ + các chữ thành phần cũng có trong bảng thường gặp. */
function mergeSuggestions(first, second) {
  const seen = new Set();
  const out = [];
  for (const item of [...first, ...second]) {
    if (!item?.hanzi || seen.has(item.hanzi)) continue;
    seen.add(item.hanzi);
    out.push(item);
    if (out.length >= 8) break;
  }
  return out;
}
function localFullEntries(c) {
  const out = [commonToDict(c)];
  for (const ch of [...c.h]) {
    if (ch === c.h) continue;
    const part = COMMON_BY_HANZI.get(ch);
    if (part && !out.some((e) => e.hanzi === part.h)) out.push(commonToDict(part));
  }
  return out;
}

/** Dịch bằng Workers AI nếu có binding; không có thì dùng nguồn dịch
 *  tích hợp (endpoint dịch công khai của Google Translate, không cần
 *  cấu hình/key) để bản Netlify tra Việt <-> Trung được ngay. Mã ngôn
 *  ngữ: vi, en, zh-CN (giản thể), zh-TW (phồn thể). */
async function aiTranslate(env, text, sourceLang, targetLang) {
  if (!text) return null;
  const key = `tr:${sourceLang}>${targetLang}:${text}`;
  const hit = memGet(key);
  if (hit !== undefined) return hit;
  const out = await aiTranslateRaw(env, text, sourceLang, targetLang);
  if (out) memSet(key, out, 30 * 60_000);
  return out;
}
async function aiTranslateRaw(env, text, sourceLang, targetLang) {
  if (!env || !text) return builtinTranslate(text, sourceLang, targetLang);
  if (typeof env.TRANSLATE === "function") {
    try { const t = await env.TRANSLATE(text, sourceLang, targetLang); if (t) return t; } catch { /* thử nguồn tiếp */ }
  }
  if (!env.AI) return builtinTranslate(text, sourceLang, targetLang);
  try {
    const out = await env.AI.run("@cf/meta/m2m100-1.2b", {
      text,
      source_lang: sourceLang,
      target_lang: targetLang,
    });
    const t = String(out?.translated_text ?? "").trim();
    if (t) return t;
  } catch {
    // thử nguồn tích hợp bên dưới
  }
  return builtinTranslate(text, sourceLang, targetLang);
}
async function googleTranslateOnce(host, text, sourceLang, targetLang) {
  const url =
    host === "clients5"
      ? "https://clients5.google.com/translate_a/t?client=dict-chrome-ex" +
        `&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(targetLang)}` +
        `&q=${encodeURIComponent(text)}`
      : "https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&dt=t" +
        `&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(targetLang)}` +
        `&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(4500),
  });
  if (!res.ok) throw new Error(`translate ${res.status}`);
  const data = await res.json();
  // translate.googleapis.com: [[["bản dịch","nguồn",...]],...]
  // clients5: ["bản dịch"] (hoặc cùng dạng lồng nhau như trên)
  let t = "";
  if (Array.isArray(data) && typeof data[0] === "string") t = data[0];
  else if (Array.isArray(data?.[0])) {
    t = data[0].map((seg) => String(seg?.[0] ?? "")).join("");
  }
  t = t.trim();
  if (!t) throw new Error("translate empty");
  return t;
}
async function myMemoryTranslate(text, sourceLang, targetLang) {
  const pair = `${sourceLang}|${targetLang}`;
  const url =
    "https://api.mymemory.translated.net/get" +
    `?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(pair)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
  if (!res.ok) return null;
  const data = await res.json();
  const t = String(data?.responseData?.translatedText ?? "").trim();
  // Hết quota MyMemory trả câu cảnh báo thay vì bản dịch: loại bỏ.
  if (!t || /MYMEMORY WARNING|INVALID|QUERY LENGTH LIMIT/i.test(t)) return null;
  return t;
}
async function builtinTranslate(text, sourceLang, targetLang) {
  if (!text) return null;
  // Đổi hệ chữ giản<->phồn: bảng OpenCC tại chỗ, không qua mạng nữa
  // (đây từng là mắt xích làm tra 猫/学习 rỗng khi Google throttle).
  if (sourceLang === "zh-CN" && targetLang === "zh-TW") return toTraditionalLocal(text);
  if (sourceLang === "zh-TW" && targetLang === "zh-CN") return toSimplifiedLocal(text);
  // Hai host Google chạy ĐUA: host nào trả trước dùng host đó, một host
  // bị 429 không kéo cả lượt tra chờ hết timeout.
  try {
    return await Promise.any([
      googleTranslateOnce("googleapis", text, sourceLang, targetLang),
      googleTranslateOnce("clients5", text, sourceLang, targetLang),
    ]);
  } catch {
    // cả hai host Google đều lỗi: dự phòng MyMemory
  }
  try {
    return await myMemoryTranslate(text, sourceLang, targetLang);
  } catch {
    return null;
  }
}
/** Dịch NHIỀU đoạn trong MỘT lượt gọi mạng (nối bằng dấu phân cách
 *  @@@ mà nguồn dịch giữ nguyên): làm giàu 8 mục từ chỉ còn 2 lượt
 *  dịch thay vì 16 lượt song song dễ bị nguồn ngoài chặn/chậm. */
async function aiTranslateBatch(env, texts, sourceLang, targetLang) {
  const list = texts.map((t) => String(t ?? ""));
  if (list.length === 0) return [];
  if (list.length === 1) return [await aiTranslate(env, list[0], sourceLang, targetLang)];
  if (!env || !env.AI) {
    const joined = await builtinTranslate(list.join("\n@@@\n"), sourceLang, targetLang);
    if (joined) {
      const parts = joined.split(/\s*@@@\s*/).map((x) => x.trim());
      if (parts.length === list.length && parts.every(Boolean)) {
        parts.forEach((v, i) => memSet(`tr:${sourceLang}>${targetLang}:${list[i]}`, v, 30 * 60_000));
        return parts;
      }
    }
  }
  return Promise.all(list.map((t) => aiTranslate(env, t, sourceLang, targetLang)));
}
/** Làm giàu các mục từ: giản thể đổi tại chỗ (OpenCC), nghĩa Việt lấy
 *  từ bảng thường gặp nếu có, còn lại dịch gloss Anh theo lô. Trả
 *  {list, degraded}: degraded = có mục phải để nguyên gloss tiếng Anh
 *  vì nguồn dịch lỗi — bản đó KHÔNG được cache vĩnh viễn. */
async function enrichEntries(env, raw, headHints = {}) {
  const simps = raw.map((e, i) =>
    i === 0 && headHints.simplified ? headHints.simplified : toSimplifiedLocal(e.hanzi),
  );
  const localVi = simps.map((simp, i) => {
    if (i === 0 && headHints.vietnamese) return headHints.vietnamese;
    return COMMON_BY_HANZI.get(simp)?.v ?? null;
  });
  const needIdx = raw.map((_, i) => i).filter((i) => !localVi[i] && raw[i].english);
  const vis = needIdx.length
    ? await aiTranslateBatch(env, needIdx.map((i) => raw[i].english), "en", "vi")
    : [];
  const viByIdx = new Map(needIdx.map((idx, j) => [idx, vis[j] ?? null]));
  let degraded = false;
  const list = raw.map((e, i) => {
    let viet = localVi[i] || (viByIdx.get(i) && viByIdx.get(i).trim()) || "";
    if (!viet) {
      viet = e.english;
      if (e.english) degraded = true;
    }
    return {
      hanzi: simps[i],
      simplified: simps[i],
      pinyin: e.pinyin,
      vietnamese: viet,
      english: e.english,
      pos: e.pos,
    };
  });
  return { list, degraded };
}
/** Đổi chữ Hán sang phồn thể (API từ điển Đài Loan chỉ nhận phồn thể). */
async function toTraditional(env, text) {
  return toTraditionalLocal(text);
}
/** Đổi chữ Hán sang giản thể (damu chỉ hiển thị giản thể). */
async function toSimplified(env, text) {
  return toSimplifiedLocal(text);
}
/** Tra một từ nhiều chữ trong API; kèm các chữ thành phần. */
async function lookupWord(text) {
  const d = await apiGet(`/words/${encodeURIComponent(text)}`);
  if (!d) return null;
  const entry = charToEntry(d);
  if (!entry.hanzi) return null;
  const components = (Array.isArray(d.characters) ? d.characters : [])
    .map(charToEntry)
    .filter((c) => c.hanzi && c.hanzi !== entry.hanzi);
  return { entry, components };
}
/** Tra một chữ đơn; kèm tối đa 4 từ ví dụ (tải song song). */
async function lookupChar(text, withExamples = true) {
  const d = await apiGet(`/characters/${encodeURIComponent(text)}`);
  if (!d) return null;
  const entry = charToEntry(d);
  if (!entry.hanzi) return null;
  if (!withExamples) return { entry, examples: [] };
  const words = Array.isArray(d.example_words) ? d.example_words : [];
  const fetched = await Promise.all(
    words.slice(0, 4).map(async (w) => {
      const wd = await apiGet(`/words/${encodeURIComponent(w)}`);
      if (!wd) return null;
      const e = charToEntry(wd);
      return e.hanzi ? e : null;
    }),
  );
  return { entry, examples: fetched.filter(Boolean) };
}
/** Ứng viên rút gọn từ bản dịch dạng cụm: 有礼貌的 -> 礼貌 (bỏ 的 cuối,
 *  bỏ 有/是/很 đầu) để khớp mục từ thật trong API. */
function chineseCandidates(chinese) {
  const text = String(chinese ?? "").trim();
  const out = [];
  const push = (v) => { if (v && HAS_HAN.test(v) && !out.includes(v)) out.push(v); };
  let t = text.replace(/[。．.，,、；;：:！!？?\s]+$/u, "");
  push(t);
  if (t.endsWith("的")) { t = t.slice(0, -1); push(t); }
  for (const head of ["有", "是", "很"]) {
    if (t.startsWith(head) && t.length > 1) push(t.slice(1));
  }
  // Ưu tiên ứng viên ngắn có mục từ thật: thử bản rút gọn trước bản cụm.
  return out.sort((a, b) => a.length - b.length);
}
/** Mục từ cho chữ/từ Hán bất kỳ (giản hay phồn): tra nguyên văn và
 *  đổi sang phồn thể SONG SONG (không chờ tra nguyên văn hỏng mới đổi),
 *  ghép từ từng chữ nếu API thiếu mục riêng (vd 你好).
 *  headOnly=true: chỉ mục chính, không tải từ ví dụ (kết quả chính
 *  hiện trước, ví dụ tải ở pha full). */
async function fetchHanEntries(env, hanText, headOnly = false) {
  const text = String(hanText ?? "").trim();
  if (!text) return [];
  const single = [...text].length === 1;
  const lookup = (t) => (single ? lookupChar(t, !headOnly) : lookupWord(t));
  const pack = (hit) =>
    headOnly ? [hit.entry] : [hit.entry, ...(hit.examples ?? hit.components ?? [])];
  // API Đài Loan chỉ có dữ liệu phồn thể: đổi tại chỗ rồi tra MỘT lượt
  // đúng dạng, không tốn lượt tra nguyên văn giản thể chắc chắn rỗng.
  const trad = toTraditionalLocal(text);
  const direct = await lookup(trad);
  if (direct) return pack(direct);
  if (trad !== text) {
    const viaOriginal = await lookup(text);
    if (viaOriginal) return pack(viaOriginal);
  }
  if (single) return [];
  const base = trad;
  const chars = [...base];
  const fetchedChars = await Promise.all(
    chars.map((ch) => apiGet(`/characters/${encodeURIComponent(ch)}`)),
  );
  const charEntries = [];
  for (const cd of fetchedChars) {
    if (!cd) return [];
    const e = charToEntry(cd);
    if (!e.hanzi) return [];
    charEntries.push(e);
  }
  const local = COMMON_BY_HANZI.get(toSimplifiedLocal(text));
  const gloss = local?.e || (await aiTranslate(env, text, "zh-CN", "en"));
  const head = {
    hanzi: base,
    pinyin: local?.p || charEntries.map((c) => c.pinyin).join(""),
    english: gloss || charEntries.map((c) => c.english).join("; "),
    pos: "",
  };
  return headOnly ? [head] : [head, ...charEntries];
}

// Phát âm: Baidu Fanyi TTS -> Google Translate TTS (giống bản gốc, bỏ
// nguồn TTS trên host vì Cloudflare không có host đó).
const PRONUNCIATION_SOURCES = [
  (t) => `https://fanyi.baidu.com/gettts?lan=zh&text=${encodeURIComponent(t)}&spd=3&source=web`,
  (t) => `https://translate.google.com/translate_tts?ie=UTF-8&tl=zh-CN&client=tw-ob&q=${encodeURIComponent(t)}`,
];
function looksLikeMp3(bytes) {
  if (bytes.length < 600) return false;
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  return bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0;
}
async function fetchPronunciationOnce(makeUrl, text) {
  const res = await fetch(makeUrl(text), {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
      Referer: "https://fanyi.baidu.com/",
    },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`tts ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  if (!looksLikeMp3(buf)) throw new Error("tts not mp3");
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < buf.length; i += CHUNK) bin += String.fromCharCode(...buf.subarray(i, i + CHUNK));
  return btoa(bin);
}
async function fetchPronunciationMp3(text) {
  // Baidu + Google chạy ĐUA song song: nguồn nào trả MP3 thật trước
  // dùng nguồn đó (trước đây chờ Baidu hết lượt mới tới Google).
  try {
    return await Promise.any(PRONUNCIATION_SOURCES.map((makeUrl) => fetchPronunciationOnce(makeUrl, text)));
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------
// Actions (chuyển nguyên từng action của bản gốc)
// ---------------------------------------------------------------------

function str(v, min, max, label) {
  const s = typeof v === "string" ? v : "";
  if (s.length < min || s.length > max) throw new Error(`${label} chưa hợp lệ.`);
  return s;
}
function num(v, min, max, label) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${label} chưa hợp lệ.`);
  return n;
}

const ACTIONS = {
  async register(env, args) {
    const db = env.DB;
    const email = str(args.email, 3, 120, "Email").trim().toLowerCase();
    const password = str(args.password, 6, 100, "Mật khẩu");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email chưa đúng định dạng.");
    const existing = await q1(db, "SELECT id FROM users WHERE email = ?", email);
    if (existing) throw new Error("Email này đã có tài khoản. Bạn đăng nhập nhé.");
    const salt = randomHex(16);
    const meta = await run(
      db,
      "INSERT INTO users (email, pass_hash, salt, password_set, created_at) VALUES (?, ?, ?, 1, ?)",
      email,
      await hashPassword(password, salt),
      salt,
      Date.now(),
    );
    const userId = meta.last_row_id;
    if (!userId) throw new Error("Chưa tạo được tài khoản, bạn thử lại nhé.");
    await run(db, "INSERT INTO wallets (user_id, fish) VALUES (?, 0)", userId);
    const token = await createSession(db, userId);
    return { token };
  },

  async login(env, args) {
    const db = env.DB;
    const email = str(args.email, 3, 120, "Email").trim().toLowerCase();
    const password = str(args.password, 1, 100, "Mật khẩu");
    const user = await q1(db, "SELECT * FROM users WHERE email = ?", email);
    if (!user) throw new Error("Chưa có tài khoản với email này.");
    if (user.password_set === 0) {
      throw new Error("Tài khoản này được tạo bằng Google nên chưa có mật khẩu. Bạn bấm nút Đăng nhập bằng Google nhé.");
    }
    const candidate = await hashPassword(password, user.salt);
    if (candidate !== user.pass_hash) throw new Error("Mật khẩu chưa đúng.");
    const token = await createSession(db, user.id);
    return { token };
  },

  async getAuthConfig() {
    return { googleClientId: GOOGLE_CLIENT_ID ? GOOGLE_CLIENT_ID : null, publicOrigin: PUBLIC_ORIGIN };
  },

  async loginWithGoogle(env, args) {
    const db = env.DB;
    if (!GOOGLE_CLIENT_ID) {
      throw new Error("Đăng nhập bằng Google chưa được bật: chủ web cần tạo Google OAuth Client ID cho tên miền của damu. Bạn dùng email + mật khẩu nhé.");
    }
    const idToken = str(args.idToken, 10, 4096, "Google token");
    const profile = await verifyGoogleIdToken(idToken);
    if (!profile) throw new Error("Google chưa xác thực được lần đăng nhập này. Bạn thử lại nhé.");
    const bySub = await q1(db, "SELECT * FROM users WHERE google_sub = ?", profile.sub);
    if (bySub) {
      const token = await createSession(db, bySub.id);
      return { token, linked: false, created: false };
    }
    const existing = await q1(db, "SELECT * FROM users WHERE email = ?", profile.email);
    if (existing) {
      if (existing.google_sub && existing.google_sub !== profile.sub) {
        throw new Error("Email này đã liên kết với một tài khoản Google khác.");
      }
      await run(db, "UPDATE users SET google_sub = ? WHERE id = ?", profile.sub, existing.id);
      const token = await createSession(db, existing.id);
      return { token, linked: true, created: false };
    }
    const salt = randomHex(16);
    const meta = await run(
      db,
      "INSERT INTO users (email, pass_hash, salt, google_sub, password_set, created_at) VALUES (?, ?, ?, ?, 0, ?)",
      profile.email,
      await hashPassword(randomHex(32), salt),
      salt,
      profile.sub,
      Date.now(),
    );
    const userId = meta.last_row_id;
    if (!userId) throw new Error("Chưa tạo được tài khoản, bạn thử lại nhé.");
    await run(db, "INSERT INTO wallets (user_id, fish) VALUES (?, 0)", userId);
    const token = await createSession(db, userId);
    return { token, linked: false, created: true };
  },

  async logout(env, args) {
    await run(env.DB, "DELETE FROM sessions WHERE token = ?", String(args.token ?? ""));
    return { ok: true };
  },

  async choosePet(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const species = str(args.species, 1, 40, "Loài thú");
    const name = str(args.name, 1, 20, "Tên thú").trim();
    if (!name) throw new Error("Tên thú chưa hợp lệ.");
    if (!SPECIES.includes(species)) throw new Error("Chưa có loài thú này.");
    const existing = await q1(db, "SELECT user_id FROM pets WHERE user_id = ?", userId);
    if (existing) throw new Error("Bạn đã chọn thú rồi.");
    const now = Date.now();
    await run(
      db,
      "INSERT INTO pets (user_id, species, name, xp, hunger, health, last_seen_at, created_at) VALUES (?, ?, ?, 0, 60, 100, ?, ?)",
      userId, species, name, now, now,
    );
    return { ok: true };
  },

  async getState(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const day = str(args.day, 8, 10, "Ngày");
    const user = await q1(db, "SELECT email FROM users WHERE id = ?", userId);
    const pet = await loadPet(db, userId);
    const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
    const claims = await qAll(db, "SELECT kind FROM daily_claims WHERE user_id = ? AND day = ?", userId, day);
    const sessions = await qAll(db, "SELECT id FROM study_sessions WHERE user_id = ? AND day = ?", userId, day);
    const inv = await qAll(db, "SELECT item_key, qty FROM inventory WHERE user_id = ?", userId);
    const { bonus: houseBonus, houseName } = await loadHouseBonus(db, userId);
    const hasHouse = houseBonus > 0;
    const logo = await q1(db, "SELECT species, stage, bg, name FROM user_logos WHERE user_id = ?", userId);
    const sessionsToday = sessions.length;
    const nextAt = [5, 10, 20].find((m) => sessionsToday < m) ?? null;
    return {
      email: user?.email ?? "",
      fish: wallet?.fish ?? 0,
      pet: pet ? petView(pet, hasHouse) : null,
      loginClaimed: claims.some((c) => c.kind === "login"),
      shareClaimed: claims.some((c) => c.kind === "share"),
      sessionsToday,
      nextSessionReward: sessionReward(sessionsToday + 1).reward,
      nextMilestoneAt: nextAt,
      inventory: inv.filter((i) => i.qty > 0).map((i) => ({ itemKey: i.item_key, qty: i.qty })),
      houseBonus,
      houseName,
      logo: logo
        ? { species: logo.species, stage: logo.stage, bg: logo.bg, name: logo.name }
        : null,
    };
  },

  async claimDaily(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const day = str(args.day, 8, 10, "Ngày");
    if (args.kind !== "login" && args.kind !== "share") throw new Error("Loại nhiệm vụ chưa hợp lệ.");
    const existing = await q1(
      db,
      "SELECT id FROM daily_claims WHERE user_id = ? AND day = ? AND kind = ?",
      userId, day, args.kind,
    );
    if (existing) {
      const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
      return { fishEarned: 0, houseBonus: 0, fish: wallet?.fish ?? 0, already: true };
    }
    await run(db, "INSERT INTO daily_claims (user_id, day, kind) VALUES (?, ?, ?)", userId, day, args.kind);
    const { bonus: houseBonus } = await loadHouseBonus(db, userId);
    const earned = (args.kind === "login" ? LOGIN_FISH : SHARE_FISH) + houseBonus;
    const fish = await addFish(db, userId, earned);
    return { fishEarned: earned, houseBonus, fish, already: false };
  },

  async completeStudySession(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const day = str(args.day, 8, 10, "Ngày");
    if (!["cards", "review", "quiz", "vocab"].includes(args.kind)) throw new Error("Loại phiên học chưa hợp lệ.");
    const before = await qAll(db, "SELECT id FROM study_sessions WHERE user_id = ? AND day = ?", userId, day);
    const sessionNumber = before.length + 1;
    const { reward, milestone } = sessionReward(sessionNumber);
    const { bonus: houseBonus } = await loadHouseBonus(db, userId);
    const earned = reward + milestone + houseBonus;
    await run(
      db,
      "INSERT INTO study_sessions (user_id, day, kind, fish_earned, created_at) VALUES (?, ?, ?, ?, ?)",
      userId, day, args.kind, earned, Date.now(),
    );
    const fish = await addFish(db, userId, earned);
    const pet = await loadPet(db, userId);
    if (pet) await run(db, "UPDATE pets SET xp = ? WHERE user_id = ?", pet.xp + 5, userId);
    return { fishEarned: earned, milestoneBonus: milestone, houseBonus, fish, sessionsToday: sessionNumber };
  },

  async feedPet(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const item = ITEMS[String(args.itemKey ?? "")];
    if (!item || item.kind !== "food") throw new Error("Vật phẩm này không phải thức ăn.");
    const pet = await loadPet(db, userId);
    if (!pet) throw new Error("Bạn chưa chọn thú.");
    const inv = await q1(db, "SELECT qty FROM inventory WHERE user_id = ? AND item_key = ?", userId, args.itemKey);
    if (!inv || inv.qty <= 0) throw new Error("Bạn chưa có món này. Ghé shop Bác Gấu mua nhé!");
    await changeInventory(db, userId, String(args.itemKey), -1);
    const hunger = Math.min(100, pet.hunger + (item.hunger ?? 0));
    const health = Math.min(100, pet.health + (item.health ?? 0));
    const xp = pet.xp + (item.xp ?? 0);
    await run(db, "UPDATE pets SET hunger = ?, health = ?, xp = ?, last_fed_at = ? WHERE user_id = ?", hunger, health, xp, Date.now(), userId);
    return { ok: true, hunger, xp, stage: stageOf(xp) };
  },

  async buyItem(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const item = ITEMS[String(args.itemKey ?? "")];
    if (!item) throw new Error("Chưa có vật phẩm này.");
    const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
    const fish = wallet?.fish ?? 0;
    if (fish < item.price) throw new Error("Chưa đủ cá. Làm thêm nhiệm vụ nhé!");
    const next = await addFish(db, userId, -item.price);
    await changeInventory(db, userId, String(args.itemKey), 1);
    return { ok: true, fish: next };
  },

  async saveLogo(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const species = str(args.species, 1, 40, "Loài thú");
    if (!SPECIES.includes(species)) throw new Error("Chưa có loài thú này.");
    const stage = Math.trunc(num(args.stage, 1, 3, "Giai đoạn"));
    const bg = str(args.bg, 7, 7, "Màu nền");
    if (!/^#[0-9a-fA-F]{6}$/.test(bg)) throw new Error("Màu nền chưa hợp lệ.");
    const name = typeof args.name === "string" ? args.name.trim().slice(0, 16) : "";
    await run(
      db,
      "INSERT INTO user_logos (user_id, species, stage, bg, name, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET species = excluded.species, stage = excluded.stage, bg = excluded.bg, name = excluded.name, updated_at = excluded.updated_at",
      userId, species, stage, bg, name, Date.now(),
    );
    return { ok: true };
  },

  async clearLogo(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    await run(db, "DELETE FROM user_logos WHERE user_id = ?", userId);
    return { ok: true };
  },

  async getCatalog() {
    return {
      items: Object.entries(ITEMS).map(([key, it]) => ({
        key, name: it.name, kind: it.kind, price: it.price, cell: it.cell,
        house: !!it.house, houseBonus: it.houseBonus ?? 0, hunger: it.hunger ?? 0, xp: it.xp ?? 0,
      })),
    };
  },

  async getRadicals() {
    return {
      radicals: RADICALS.map((r) => ({
        n: r.n, han: r.han,
        pinyin: r.pinyin ? r.pinyin : null,
        viet: r.viet ? r.viet : null,
        mean: r.mean,
        strokes: typeof r.strokes === "number" ? r.strokes : null,
        note: r.note ? r.note : null,
      })),
    };
  },

  async getRadicalProgress(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const rows = await qAll(db, "SELECT n, box, status FROM radical_progress WHERE user_id = ?", userId);
    return { progress: rows.map((r) => ({ n: r.n, box: r.box, status: r.status })) };
  },

  async saveRadicalProgress(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    if (!Array.isArray(args.changes) || args.changes.length < 1 || args.changes.length > 600) {
      throw new Error("Thay đổi chưa hợp lệ.");
    }
    const stmts = args.changes.map((c) => {
      if (!["new", "learning", "known"].includes(c.status)) throw new Error("Trạng thái chưa hợp lệ.");
      return db
        .prepare(
          "INSERT INTO radical_progress (user_id, n, box, status) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, n) DO UPDATE SET box = excluded.box, status = excluded.status",
        )
        .bind(userId, Math.trunc(num(c.n, 1, 540, "Bộ thủ")), Math.trunc(num(c.box, 0, 5, "Hộp")), c.status);
    });
    await db.batch(stmts);
    return { ok: true };
  },

  async getRadicalDoorState(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const row = await q1(db, "SELECT queue FROM radical_door_state WHERE user_id = ?", userId);
    let queue = [];
    try {
      const parsed = JSON.parse(row?.queue ?? "[]");
      if (Array.isArray(parsed)) {
        queue = parsed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 540);
      }
    } catch { queue = []; }
    return { queue };
  },

  async saveRadicalDoorState(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    if (!Array.isArray(args.queue) || args.queue.length > 10) {
      throw new Error("Hàng đợi ôn lại chưa hợp lệ.");
    }
    const queue = [...new Set(args.queue.map((n) => Math.trunc(num(n, 1, 540, "Bộ thủ"))))];
    await run(
      db,
      "INSERT INTO radical_door_state (user_id, queue, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET queue = excluded.queue, updated_at = excluded.updated_at",
      userId, JSON.stringify(queue), Date.now(),
    );
    return { ok: true, queue };
  },

  async dictSuggest(env, args) {
    const db = env.DB;
    await requireUser(db, args.token);
    const q = str(args.query, 1, 40, "Từ tra").trim();
    // Gợi ý tại chỗ TRƯỚC (không mạng): gõ "lễ" ra ngay 礼貌/礼物/节日,
    // gõ "n" ra từ pinyin bắt đầu bằng n, gõ chữ Hán ra từ chứa chữ đó.
    // Đủ gợi ý tại chỗ thì trả luôn — nhanh và không phụ thuộc nguồn ngoài.
    const local = localMatches(q, 8).map((c) => ({ hanzi: c.h, pinyin: c.p }));
    if (local.length >= 4) return { suggestions: local };
    // Cache v3: tách khỏi cache v2 cũ (từng lưu gợi ý RỖNG vĩnh viễn
    // khi nguồn dịch lỗi — "lễ" trả [] mãi). Chỉ cache kết quả không rỗng.
    const cacheKey = `sug:v3:${q.toLowerCase()}`;
    const mem = memGet(cacheKey);
    if (mem && mem.length > 0) return { suggestions: mergeSuggestions(local, mem) };
    const cached = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", cacheKey);
    if (cached) {
      try {
        const suggestions = JSON.parse(cached.payload);
        if (Array.isArray(suggestions) && suggestions.length > 0) {
          memSet(cacheKey, suggestions);
          return { suggestions: mergeSuggestions(local, suggestions) };
        }
      } catch { /* lấy lại bên dưới */ }
    }
    let out = [];
    if (HAS_VIET.test(q)) {
      // Gõ tiếng Việt chưa có trong bảng tại chỗ: dịch cả cụm sang giản
      // thể rồi lấy mục chính làm gợi ý (nướ -> nước -> 水).
      const chinese = await aiTranslate(env, q, "vi", "zh-CN");
      if (chinese && HAS_HAN.test(chinese)) {
        for (const cand of chineseCandidates(chinese)) {
          const entries = await fetchHanEntries(env, cand, true);
          if (entries.length > 0) {
            out = entries.slice(0, 4).map((e) => ({ hanzi: e.hanzi, pinyin: e.pinyin }));
            break;
          }
        }
      }
    } else if (HAS_HAN.test(q)) {
      const entries = await fetchHanEntries(env, q, true);
      out = entries.slice(0, 4).map((e) => ({ hanzi: e.hanzi, pinyin: e.pinyin }));
    } else {
      const data = await apiGet(`/search?q=${encodeURIComponent(q)}&limit=8`);
      if (data) {
        const chars = Array.isArray(data.characters) ? data.characters : [];
        const words = Array.isArray(data.words) ? data.words : [];
        out = [...words, ...chars]
          .map((c) => { const e = charToEntry(c); return { hanzi: e.hanzi, pinyin: e.pinyin }; })
          .filter((x) => x.hanzi)
          .slice(0, 8);
      }
    }
    // Giản thể đổi tại chỗ bằng OpenCC, không qua nguồn dịch.
    out = out.map((x) => ({ hanzi: toSimplifiedLocal(x.hanzi), pinyin: x.pinyin }));
    const merged = mergeSuggestions(local, out);
    if (merged.length > 0) {
      memSet(cacheKey, merged);
      await run(db, "INSERT OR IGNORE INTO dict_cache (key, payload, created_at) VALUES (?, ?, ?)", cacheKey, JSON.stringify(merged), Date.now());
    }
    return { suggestions: merged };
  },

  async dictSearch(env, args) {
    const db = env.DB;
    await requireUser(db, args.token);
    const q = str(args.query, 1, 60, "Từ tra").trim();
    // Hai pha: "main" chỉ mục chính (hiện ngay), "full" kèm ví dụ/mục
    // phụ tải sau. Mặc định full để tương thích client cũ.
    const phase = args.phase === "main" ? "main" : "full";
    const headOnly = phase === "main";
    // Lớp tại chỗ: từ thường gặp trả kết quả chính TỨC THÌ ở pha main,
    // không chờ mạng (lễ phép/nước Mỹ/xin chào/猫/学习 đều ở đây).
    const local = localExact(q);
    if (headOnly && local) {
      return { entries: [commonToDict(local)], failed: false, partial: true };
    }
    // Cache v3: tách khỏi cache cũ (bản cũ có thể chứa kết quả phồn thể
    // / gloss Anh khi nguồn dịch từng lỗi). Chỉ nhận cache không rỗng.
    const fullKey = `dict:v3:full:${q.toLowerCase()}`;
    const cacheKey = headOnly ? `dict:v3:main:${q.toLowerCase()}` : fullKey;
    const memFull = memGet(fullKey);
    if (memFull && memFull.length > 0) return { entries: memFull, failed: false, partial: false };
    const mem = memGet(cacheKey);
    if (mem && mem.length > 0) return { entries: mem, failed: false, partial: headOnly };
    const cachedFull = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", fullKey);
    if (cachedFull) {
      try {
        const entries = JSON.parse(cachedFull.payload);
        if (Array.isArray(entries) && entries.length > 0) {
          memSet(fullKey, entries);
          return { entries, failed: false, partial: false };
        }
      } catch { /* lấy lại bên dưới */ }
    }
    if (headOnly) {
      const cachedMain = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", cacheKey);
      if (cachedMain) {
        try {
          const entries = JSON.parse(cachedMain.payload);
          if (Array.isArray(entries) && entries.length > 0) {
            memSet(cacheKey, entries);
            return { entries, failed: false, partial: true };
          }
        } catch { /* lấy lại bên dưới */ }
      }
    }
    let raw = [];
    const headHints = {};
    if (local) {
      // Pha full của từ thường gặp: mục chính tại chỗ đứng đầu, nguồn
      // ngoài chỉ bổ sung ví dụ/mục phụ phía sau (lỗi cũng không sao).
      headHints.simplified = local.h;
      headHints.vietnamese = local.v;
    }
    if (HAS_HAN.test(q)) {
      raw = await fetchHanEntries(env, q, headOnly);
      if (raw.length === 0) {
        const sdata = await apiGet(`/search?q=${encodeURIComponent(toTraditionalLocal(q))}&limit=10`);
        if (sdata) {
          const words = Array.isArray(sdata.words) ? sdata.words : [];
          raw = words.map(charToEntry).filter((e) => e.hanzi);
          if (headOnly) raw = raw.slice(0, 1);
        }
      }
    } else if (HAS_VIET.test(q) && !local) {
      // Việt -> Trung cho từ lạ: dịch thẳng cả cụm sang giản thể
      // (lễ phép -> 有礼貌的 -> ứng viên 礼貌). Pha main bỏ qua đường
      // tìm theo tiếng Anh để hiện mục chính nhanh nhất.
      const chinesePromise = aiTranslate(env, q, "vi", "zh-CN");
      const englishPromise = headOnly ? Promise.resolve(null) : aiTranslate(env, q, "vi", "en");
      const chinese = await chinesePromise;
      const hanEntries = await (async () => {
        if (!chinese || !HAS_HAN.test(chinese)) return [];
        for (const cand of chineseCandidates(chinese)) {
          const entries = await fetchHanEntries(env, cand, headOnly);
          if (entries.length > 0) {
            if (headOnly && [...entries[0].hanzi].length === [...cand].length) {
              headHints.simplified = toSimplifiedLocal(cand);
              headHints.vietnamese = q;
            }
            return entries;
          }
        }
        return [];
      })();
      raw.push(...hanEntries);
      if (!headOnly) {
        // Mục phụ theo tiếng Anh có hạn chờ 3 giây: nguồn ngoài chậm
        // thì bỏ qua, không giữ kết quả chính chờ theo.
        const english = await englishPromise;
        const englishQuery = (english && english.trim()) || q;
        const data = await Promise.race([
          apiGet(`/search?q=${encodeURIComponent(englishQuery)}&limit=10`),
          new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
        ]);
        if (data) {
          const chars = Array.isArray(data.characters) ? data.characters : [];
          const words = Array.isArray(data.words) ? data.words : [];
          const seen = new Set(raw.map((e) => e.hanzi));
          for (const e of [...words, ...chars].map(charToEntry)) {
            if (e.hanzi && !seen.has(e.hanzi)) {
              seen.add(e.hanzi);
              raw.push(e);
            }
          }
        }
      }
      raw = raw.slice(0, headOnly ? 1 : 8);
    } else if (local) {
      // Từ thường gặp gõ tiếng Việt/pinyin, pha full: lấy ví dụ/mục phụ
      // từ API theo chữ Hán của mục chính (hạn chờ ngắn, lỗi thì thôi).
      const extra = await Promise.race([
        fetchHanEntries(env, local.h, false),
        new Promise((resolve) => setTimeout(() => resolve([]), 3500)),
      ]);
      raw = extra.slice(0, 8);
    } else {
      const data = await apiGet(`/search?q=${encodeURIComponent(q)}&limit=10`);
      if (data) {
        const chars = Array.isArray(data.characters) ? data.characters : [];
        const words = Array.isArray(data.words) ? data.words : [];
        raw = [...words, ...chars].map(charToEntry).filter((e) => e.hanzi).slice(0, headOnly ? 3 : 8);
      }
    }
    if (raw.length === 0) {
      // Đường dự phòng cuối: mục tại chỗ / khớp một phần — từ thường
      // gặp không bao giờ trả rỗng kể cả khi mọi nguồn ngoài cùng lỗi.
      if (local) {
        return { entries: headOnly ? [commonToDict(local)] : localFullEntries(local), failed: false, partial: headOnly };
      }
      const partial = localMatches(q, 8);
      if (partial.length > 0) {
        return { entries: partial.map(commonToDict), failed: false, partial: headOnly };
      }
      return { entries: [], failed: true, partial: false };
    }
    const { list: enriched, degraded } = await enrichEntries(env, raw, headHints);
    // Mục chính tại chỗ luôn đứng đầu đúng giản thể/pinyin/nghĩa Việt.
    let finalEntries = enriched;
    if (local) {
      const head = commonToDict(local);
      finalEntries = [head, ...enriched.filter((e) => e.hanzi !== local.h)].slice(0, 8);
    }
    if (finalEntries.length === 0) return { entries: [], failed: true, partial: false };
    memSet(cacheKey, finalEntries, degraded ? 60_000 : 10 * 60_000);
    // Bản degraded (nghĩa còn gloss Anh do nguồn dịch lỗi) không ghi
    // cache vĩnh viễn: lần tra sau thử lại nguồn dịch.
    if (!degraded) {
      await run(db, "INSERT OR IGNORE INTO dict_cache (key, payload, created_at) VALUES (?, ?, ?)", cacheKey, JSON.stringify(finalEntries), Date.now());
    }
    return { entries: finalEntries, failed: false, partial: headOnly };
  },

  async claimFruitReward(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const instanceId = str(args.instanceId, 8, 80, "Lượt chơi");
    const radicalN = Math.trunc(num(args.radicalN, 1, 540, "Bộ thủ"));
    const answerMean = str(args.answerMean, 1, 200, "Đáp án");
    const radical = RADICALS.find((r) => r.n === radicalN);
    if (!radical) throw new Error("Bộ thủ chưa hợp lệ.");
    const correct = radical.mean === answerMean;
    if (!correct) {
      const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
      return { correct: false, fishEarned: 0, fish: wallet?.fish ?? 0, already: false };
    }
    // Chống cộng trùng: mỗi quả hứng được có một instanceId riêng;
    // ghi dấu vào dict_cache, lượt lặp/tải lại không cộng thêm cá.
    const key = `fruit:${userId}:${instanceId}`;
    const marker = `${radicalN}:${randomHex(8)}`;
    const existing = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", key);
    if (existing) {
      const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
      return { correct: true, fishEarned: 0, fish: wallet?.fish ?? 0, already: true };
    }
    await run(db, "INSERT OR IGNORE INTO dict_cache (key, payload, created_at) VALUES (?, ?, ?)", key, marker, Date.now());
    const check = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", key);
    if (!check || check.payload !== marker) {
      const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
      return { correct: true, fishEarned: 0, fish: wallet?.fish ?? 0, already: true };
    }
    const fish = await addFish(db, userId, 2);
    return { correct: true, fishEarned: 2, fish, already: false };
  },

  async claimMemoryReward(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const instanceId = str(args.instanceId, 8, 80, "Lượt chơi");
    const pairNs = Array.isArray(args.pairNs) ? args.pairNs.map((n) => Math.trunc(Number(n))) : [];
    const distinct = [...new Set(pairNs)];
    if (distinct.length < 2 || distinct.length > 8 || distinct.length !== pairNs.length) {
      throw new Error("Các cặp bộ thủ chưa hợp lệ.");
    }
    if (!distinct.every((n) => RADICALS.some((r) => r.n === n))) {
      throw new Error("Bộ thủ chưa hợp lệ.");
    }
    // Chống cộng trùng: mỗi ván thắng có một instanceId riêng; ghi dấu
    // vào dict_cache, tải lại/lặp lại không cộng thêm cá.
    const key = `memory:${userId}:${instanceId}`;
    const marker = `${distinct.join(",")}:${randomHex(8)}`;
    const existing = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", key);
    if (existing) {
      const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
      return { fishEarned: 0, fish: wallet?.fish ?? 0, already: true };
    }
    await run(db, "INSERT OR IGNORE INTO dict_cache (key, payload, created_at) VALUES (?, ?, ?)", key, marker, Date.now());
    const check = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", key);
    if (!check || check.payload !== marker) {
      const wallet = await q1(db, "SELECT fish FROM wallets WHERE user_id = ?", userId);
      return { fishEarned: 0, fish: wallet?.fish ?? 0, already: true };
    }
    const fish = await addFish(db, userId, 5);
    return { fishEarned: 5, fish, already: false };
  },

  async getWordAudio(env, args) {
    const db = env.DB;
    await requireUser(db, args.token);
    const text = str(args.text, 1, 60, "Từ").trim();
    const cacheKey = `tts:zh:v2:${text}`;
    const cached = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached.payload);
        if (typeof parsed.audioBase64 === "string" && parsed.audioBase64) return { audioBase64: parsed.audioBase64 };
      } catch { /* lấy lại bên dưới */ }
    }
    const audioBase64 = await fetchPronunciationMp3(text);
    if (audioBase64) {
      await run(db, "INSERT OR IGNORE INTO dict_cache (key, payload, created_at) VALUES (?, ?, ?)", cacheKey, JSON.stringify({ audioBase64 }), Date.now());
    }
    return { audioBase64 };
  },

  async listVocab(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const sets = await qAll(db, "SELECT * FROM vocab_sets WHERE user_id = ?", userId);
    const out = [];
    for (const s of sets) {
      const words = await qAll(db, "SELECT * FROM vocab_words WHERE set_id = ?", s.id);
      out.push({
        id: s.id, name: s.name,
        words: words.map((w) => ({ id: w.id, hanzi: w.hanzi, simplified: w.simplified, pinyin: w.pinyin, meaning: w.meaning })),
      });
    }
    return { sets: out };
  },

  async createVocabSet(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const name = str(args.name, 1, 60, "Tên bộ").trim();
    if (!name) throw new Error("Tên bộ chưa hợp lệ.");
    const meta = await run(db, "INSERT INTO vocab_sets (user_id, name, created_at) VALUES (?, ?, ?)", userId, name, Date.now());
    if (!meta.last_row_id) throw new Error("Chưa tạo được bộ từ vựng.");
    return { id: meta.last_row_id };
  },

  async deleteVocabSet(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const setId = Math.trunc(num(args.setId, 1, Number.MAX_SAFE_INTEGER, "Bộ từ"));
    const row = await q1(db, "SELECT id FROM vocab_sets WHERE id = ? AND user_id = ?", setId, userId);
    if (!row) throw new Error("Không tìm thấy bộ từ vựng.");
    await run(db, "DELETE FROM vocab_words WHERE set_id = ?", setId);
    await run(db, "DELETE FROM vocab_sets WHERE id = ?", setId);
    return { ok: true };
  },

  async addVocabWord(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const setId = Math.trunc(num(args.setId, 1, Number.MAX_SAFE_INTEGER, "Bộ từ"));
    const set = await q1(db, "SELECT id FROM vocab_sets WHERE id = ? AND user_id = ?", setId, userId);
    if (!set) throw new Error("Không tìm thấy bộ từ vựng.");
    const hanzi = str(args.hanzi, 1, 40, "Từ").trim();
    if (!hanzi) throw new Error("Từ chưa hợp lệ.");
    const dup = await q1(db, "SELECT id FROM vocab_words WHERE set_id = ? AND hanzi = ?", setId, hanzi);
    if (dup) throw new Error("Từ này đã có trong bộ rồi.");
    const meta = await run(
      db,
      "INSERT INTO vocab_words (set_id, hanzi, simplified, pinyin, meaning) VALUES (?, ?, ?, ?, ?)",
      setId, hanzi,
      typeof args.simplified === "string" ? args.simplified.slice(0, 40) : "",
      typeof args.pinyin === "string" ? args.pinyin.slice(0, 80) : "",
      typeof args.meaning === "string" ? args.meaning.slice(0, 300) : "",
    );
    if (!meta.last_row_id) throw new Error("Chưa thêm được từ.");
    return { id: meta.last_row_id };
  },

  async removeVocabWord(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const wordId = Math.trunc(num(args.wordId, 1, Number.MAX_SAFE_INTEGER, "Từ"));
    const word = await q1(db, "SELECT * FROM vocab_words WHERE id = ?", wordId);
    if (!word) throw new Error("Không tìm thấy từ.");
    const set = await q1(db, "SELECT id FROM vocab_sets WHERE id = ? AND user_id = ?", word.set_id, userId);
    if (!set) throw new Error("Không tìm thấy bộ từ vựng.");
    await run(db, "DELETE FROM vocab_words WHERE id = ?", wordId);
    return { ok: true };
  },
};

// ---------------------------------------------------------------------
// Dispatcher: POST {action, args} -> {data} | {error}
// ---------------------------------------------------------------------

async function handleActions(request, env) {
  if (request.method !== "POST") {
    return Response.json({ error: "Chỉ hỗ trợ POST." }, { status: 405 });
  }
  if (!env || !env.DB) {
    return Response.json(
      { error: "Máy chủ chưa nhận được cơ sở dữ liệu Netlify Database (biến NETLIFY_DB_URL chưa được cấp). Chủ web deploy lại thư mục gói damu-netlify mới nhất — Netlify tự tạo database khi thấy gói @netlify/database trong gói — rồi thử lại nhé." },
      { status: 500 },
    );
  }
  let body = null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dữ liệu gửi lên chưa hợp lệ." }, { status: 400 });
  }
  const action = typeof body?.action === "string" ? body.action : "";
  const handler = ACTIONS[action];
  if (!handler) {
    return Response.json({ error: `Không có chức năng "${action}".` }, { status: 404 });
  }
  try {
    await ensureSchema(env.DB);
    const data = await handler(env, body.args ?? {});
    return Response.json({ data });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Đã có lỗi, bạn thử lại nhé.";
    return Response.json({ error: msg }, { status: 400 });
  }
}


// =====================================================================
// damu — lớp cơ sở dữ liệu Postgres cho bản Netlify.
//
// Vì sao Postgres: bản Netlify cũ dùng SQLite (Turso / file cục bộ).
// File cục bộ không ghi được trong Netlify Functions (hệ thống file
// chỉ đọc + tạm thời) nên đăng ký lỗi; Turso thì bắt chủ web đăng ký
// thêm một dịch vụ ngoài. Bản này dùng NETLIFY DATABASE — Postgres do
// chính Netlify quản (hạ tầng Neon): chỉ cần gói `@netlify/database`
// nằm trong package.json là Netlify TỰ cấp database khi deploy và TỰ
// bơm biến môi trường NETLIFY_DB_URL cho Functions — chủ web không
// phải đăng ký thêm gì, không phải điền biến nào.
//
// Lõi API (api-core) nói chuyện qua giao diện kiểu D1/SQLite:
//   db.prepare(sql).bind(...).first() / .all() / .run(), db.batch(...)
// Lớp này dịch dialect SQLite -> Postgres ngay trong adapter:
//   - dấu ?            -> $1, $2, ... (SQL của lõi không có ? trong
//                         chuỗi ký tự nên thay thẳng an toàn)
//   - INTEGER PRIMARY KEY AUTOINCREMENT
//                      -> BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY
//   - INTEGER trong DDL -> BIGINT (created_at/last_seen_at là epoch ms,
//                         vượt quá int4), REAL -> DOUBLE PRECISION
//   - INSERT OR IGNORE -> thêm ON CONFLICT DO NOTHING
//   - INSERT vào bảng có cột id -> thêm RETURNING id để run() trả
//                         meta.last_row_id như SQLite/D1
//   - excluded.xxx giữ nguyên (Postgres hiểu EXCLUDED, không phân biệt
//                         hoa thường)
// Giá trị trả về được chuẩn hoá: cột số nguyên mà driver trả dạng
// string/BigInt (int8) được đổi về Number, cột thực dạng string đổi
// về Number — để JSON trả cho client giữ đúng kiểu như bản SQLite.
//
// Kết nối: ưu tiên NETLIFY_DB_URL (Netlify tự cấp) -> getConnectionString()
// của @netlify/database -> DATABASE_URL (phòng khi chủ web tự gắn một
// Postgres khác). Kiểm thử cục bộ: đặt globalThis.__DAMU_PG_QUERY__ =
// async (text, params) => ({ rows }) để tiêm một Postgres thật khác
// (harness dùng PGlite — Postgres biên dịch WASM).
// Dịch từ điển (tùy chọn): LIBRETRANSLATE_URL như bản cũ.
// =====================================================================

const ID_TABLES = new Set([
  "users",
  "inventory",
  "garden",
  "daily_claims",
  "study_sessions",
  "vocab_sets",
  "vocab_words",
]);

const INT_COLS = new Set([
  "id", "user_id", "set_id", "password_set", "created_at", "last_fed_at",
  "last_seen_at", "xp", "hunger", "health", "fish", "fish_earned", "qty",
  "slot", "z", "layout_z", "n", "box",
]);
const FLOAT_COLS = new Set(["x", "y", "w", "layout_x", "layout_y", "layout_w"]);

function normRow(row) {
  if (!row || typeof row !== "object") return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === "bigint") out[k] = Number(v);
    else if (typeof v === "string" && INT_COLS.has(k) && /^-?\d+$/.test(v)) out[k] = parseInt(v, 10);
    else if (typeof v === "string" && FLOAT_COLS.has(k) && v.trim() !== "" && !Number.isNaN(Number(v))) out[k] = Number(v);
    else out[k] = v;
  }
  return out;
}

/** Dịch một câu SQL SQLite của lõi sang Postgres. */
function toPg(rawSql) {
  let sql = rawSql.trim().replace(/\s+$/, "");
  let returningId = false;
  let suffix = "";

  if (/^CREATE TABLE/i.test(sql)) {
    sql = sql
      .replace(/INTEGER PRIMARY KEY AUTOINCREMENT/gi, "BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY")
      .replace(/\bINTEGER\b/gi, "BIGINT")
      .replace(/\bREAL\b/gi, "DOUBLE PRECISION");
  }

  if (/^INSERT OR IGNORE INTO/i.test(sql)) {
    sql = sql.replace(/^INSERT OR IGNORE INTO/i, "INSERT INTO");
    suffix = " ON CONFLICT DO NOTHING";
  } else if (/^INSERT INTO/i.test(sql)) {
    const m = sql.match(/^INSERT INTO\s+"?(\w+)"?/i);
    if (m && ID_TABLES.has(m[1].toLowerCase()) && !/RETURNING/i.test(sql)) {
      returningId = true;
      suffix = " RETURNING id";
    }
  }

  let i = 0;
  sql = sql.replace(/\?/g, () => `$${++i}`);
  return { text: sql + suffix, returningId };
}

let pgPool = null;
function productionQuery() {
  if (!pgPool) {
    let cs = process.env.NETLIFY_DB_URL || "";
    if (!cs) {
      try {
        cs = getConnectionString() || "";
      } catch {
        cs = "";
      }
    }
    if (!cs) cs = process.env.DATABASE_URL || "";
    if (!cs) {
      throw new Error(
        "Máy chủ chưa nhận được cơ sở dữ liệu Netlify Database (biến NETLIFY_DB_URL chưa được cấp). " +
          "Chủ web deploy lại thư mục gói damu-netlify mới nhất — Netlify tự tạo database khi thấy gói " +
          "@netlify/database trong gói — rồi thử lại nhé.",
      );
    }
    pgPool = new Pool({ connectionString: cs, max: 3, idleTimeoutMillis: 20000, connectionTimeoutMillis: 10000 });
  }
  return async (text, params) => {
    const res = await pgPool.query(text, params);
    return { rows: res.rows };
  };
}

function getQueryFn() {
  if (typeof globalThis.__DAMU_PG_QUERY__ === "function") return globalThis.__DAMU_PG_QUERY__;
  return productionQuery();
}

function createDamuEnv() {
  function stmt(rawSql) {
    const { text, returningId } = toPg(rawSql);
    let args = [];
    const api = {
      bind(...p) {
        args = p.map((v) => (v === undefined ? null : v));
        return api;
      },
      async first() {
        const { rows } = await getQueryFn()(text, args);
        return rows.length ? normRow(rows[0]) : null;
      },
      async all() {
        const { rows } = await getQueryFn()(text, args);
        return { results: rows.map(normRow) };
      },
      async run() {
        const { rows } = await getQueryFn()(text, args);
        const id = returningId && rows.length ? Number(rows[0].id) : 0;
        return { meta: { last_row_id: Number.isFinite(id) ? id : 0 } };
      },
      _text: text,
      _args: () => args,
    };
    return api;
  }

  const DB = {
    prepare: (sql) => stmt(sql),
    async batch(stmts) {
      for (const s of stmts) await getQueryFn()(s._text, s._args());
      return [];
    },
  };

  const env = { DB };
  const lt = process.env.LIBRETRANSLATE_URL;
  if (lt) {
    env.TRANSLATE = async (text, sourceLang, targetLang) => {
      const res = await fetch(`${lt.replace(/\/$/, "")}/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: text,
          source: sourceLang === "vi" ? "vi" : "en",
          target: targetLang === "vi" ? "vi" : "en",
          format: "text",
          ...(process.env.LIBRETRANSLATE_API_KEY ? { api_key: process.env.LIBRETRANSLATE_API_KEY } : {}),
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const t = String(data?.translatedText ?? "").trim();
      return t || null;
    };
  }
  return env;
}

let cachedEnv = null;
function getDamuEnv() {
  if (!cachedEnv) cachedEnv = createDamuEnv();
  return cachedEnv;
}


// Netlify Functions (v2, Web API): route /actions khai trong config.
export default async function handler(request) {
  return handleActions(request, getDamuEnv());
}
export const config = { path: "/actions" };

