import { getDatabase } from "@netlify/database";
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

// Thưởng nhà: cá cộng thêm cho MỖI lần nhận thưởng nhiệm vụ (đăng nhập
// ngày, chia sẻ, mỗi phiên học) theo ngôi nhà tốt nhất người dùng ĐÃ SỞ
// HỮU. Khu vườn đã bỏ hẳn nên tính theo nhà trong kho (qty > 0) cộng
// nhà từng đặt trong vườn cũ (bảng garden giữ nguyên dữ liệu); có
// nhiều nhà chỉ tính nhà tốt nhất.
function houseBonusOf(ownedRows) {
  let bonus = 0;
  let houseName = null;
  for (const g of ownedRows) {
    const item = ITEMS[g.item_key];
    if (item?.houseBonus && item.houseBonus > bonus) {
      bonus = item.houseBonus;
      houseName = item.name;
    }
  }
  return { bonus, houseName };
}

/** Gộp danh sách nhà đã sở hữu từ kho + vườn cũ để tính thưởng nhà. */
async function loadOwnedHouseRows(db, userId) {
  const inv = await qAll(db, "SELECT item_key, qty FROM inventory WHERE user_id = ?", userId);
  const gardenRows = await qAll(db, "SELECT item_key FROM garden WHERE user_id = ?", userId);
  const owned = [];
  for (const i of inv) if (i.qty > 0) owned.push({ item_key: i.item_key });
  for (const g of gardenRows) owned.push({ item_key: g.item_key });
  return owned;
}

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
];

const SCHEMA_TABLES = [
  "users", "sessions", "pets", "wallets", "inventory", "garden",
  "daily_claims", "study_sessions", "radical_progress", "vocab_sets",
  "vocab_words", "dict_cache", "user_logos",
];
let schemaReady = false;
let schemaPromise = null;
async function ensureSchema(db) {
  if (schemaReady) return;
  // Nhiều request tới cùng lúc chỉ chạy khởi tạo MỘT lần (single-flight);
  // lỗi thì xoá promise để request sau thử lại.
  if (!schemaPromise) {
    schemaPromise = (async () => {
      // Kiểm tra nhanh bằng MỘT query: đủ bảng thì bỏ qua toàn bộ DDL.
      // Lần đầu (database trống) mới chạy các câu CREATE ... IF NOT EXISTS —
      // vẫn gọn trong giới hạn thời gian của một Function invocation.
      const probe = await q1(
        db,
        `SELECT count(*) AS c FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN (${SCHEMA_TABLES.map((t) => `'${t}'`).join(", ")})`,
      );
      if (Number(probe?.c ?? 0) < SCHEMA_TABLES.length) {
        await db.batch(SCHEMA_STATEMENTS.map((s) => db.prepare(s)));
      }
      schemaReady = true;
    })().catch((e) => {
      schemaPromise = null;
      throw e;
    });
  }
  await schemaPromise;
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
async function apiGet(path) {
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    return await res.json();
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

/** Dịch một câu Anh -> Việt (hoặc Việt -> Anh) bằng Workers AI nếu có. */
async function aiTranslate(env, text, sourceLang, targetLang) {
  if (!env || !text) return null;
  if (typeof env.TRANSLATE === "function") {
    try { const t = await env.TRANSLATE(text, sourceLang, targetLang); if (t) return t; } catch { /* thử nguồn tiếp */ }
  }
  if (!env.AI) return null;
  try {
    const out = await env.AI.run("@cf/meta/m2m100-1.2b", {
      text,
      source_lang: sourceLang,
      target_lang: targetLang,
    });
    const t = String(out?.translated_text ?? "").trim();
    return t || null;
  } catch {
    return null;
  }
}

/** Đổi chữ Hán sang PHỒN THỂ qua dịch vụ dịch đã cấu hình (API từ điển
 *  Đài Loan chỉ nhận đầu vào phồn thể: tra 猫/美国 đều rỗng, tra 貓/美國
 *  mới ra). Chưa cấu hình dịch vụ dịch thì trả nguyên văn — khi đó tra
 *  cứu vẫn chạy với đầu vào phồn thể, đúng giới hạn đã ghi hướng dẫn. */
async function toTraditional(env, text) {
  const t = await aiTranslate(env, text, "zh-Hans", "zh-Hant");
  return (t || text).trim() || text;
}

/** Đổi chữ Hán sang GIẢN THỂ qua dịch vụ dịch (damu chỉ hiện giản thể). */
async function toSimplified(env, text) {
  const t = await aiTranslate(env, text, "zh-Hant", "zh-Hans");
  return (t || text).trim() || text;
}

/** Tra một từ (nhiều chữ) trong API; kèm các chữ thành phần nếu có. */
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

/** Tra một chữ đơn trong API; kèm tối đa 4 từ ví dụ chứa chữ đó. */
async function lookupChar(text) {
  const d = await apiGet(`/characters/${encodeURIComponent(text)}`);
  if (!d) return null;
  const entry = charToEntry(d);
  if (!entry.hanzi) return null;
  const examples = [];
  const words = Array.isArray(d.example_words) ? d.example_words : [];
  for (const w of words.slice(0, 4)) {
    const wd = await apiGet(`/words/${encodeURIComponent(w)}`);
    if (wd) {
      const e = charToEntry(wd);
      if (e.hanzi) examples.push(e);
    }
  }
  return { entry, examples };
}

/**
 * Lấy các mục từ cho một chữ/từ Hán BẤT KỲ (giản thể hay phồn thể):
 *  1. Tra nguyên văn trong API.
 *  2. Đổi sang phồn thể rồi tra lại (API chỉ có dữ liệu phồn thể).
 *  3. Từ vẫn thiếu (ví dụ 你好 không có mục từ riêng): ghép từ TỪNG
 *     CHỮ — pinyin là pinyin chuẩn của từng chữ trong API, nghĩa Anh
 *     dịch nguyên từ qua dịch vụ dịch; không bịa dữ liệu từ hư vô.
 * Kết quả còn ở dạng API (có thể phồn thể); dictSearch/dictSuggest đổi
 * hết sang giản thể ở bước làm giàu.
 */
async function fetchHanEntries(env, hanText) {
  const text = String(hanText ?? "").trim();
  if (!text) return [];
  if (text.length === 1) {
    const direct = await lookupChar(text);
    if (direct) return [direct.entry, ...direct.examples];
    const trad = await toTraditional(env, text);
    if (trad !== text && trad.length === 1) {
      const viaTrad = await lookupChar(trad);
      if (viaTrad) return [viaTrad.entry, ...viaTrad.examples];
    }
    return [];
  }
  const direct = await lookupWord(text);
  if (direct) return [direct.entry, ...direct.components];
  const trad = await toTraditional(env, text);
  const base = trad && trad !== text ? trad : text;
  if (base !== text) {
    const viaTrad = await lookupWord(base);
    if (viaTrad) return [viaTrad.entry, ...viaTrad.components];
  }
  // Ghép từ từng chữ của dạng phồn thể (API có dữ liệu từng chữ).
  const chars = [...base];
  const charEntries = [];
  for (const ch of chars) {
    const cd = await apiGet(`/characters/${encodeURIComponent(ch)}`);
    if (!cd) return [];
    const e = charToEntry(cd);
    if (!e.hanzi) return [];
    charEntries.push(e);
  }
  const gloss = (await aiTranslate(env, text, "zh-Hans", "en")) || "";
  const head = {
    hanzi: base,
    pinyin: charEntries.map((c) => c.pinyin).join(""),
    english: gloss || charEntries.map((c) => c.english).join("; "),
    pos: "",
  };
  return [head, ...charEntries];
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
async function fetchPronunciationMp3(text) {
  for (const makeUrl of PRONUNCIATION_SOURCES) {
    try {
      const res = await fetch(makeUrl(text), {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
          Referer: "https://fanyi.baidu.com/",
        },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) continue;
      const buf = new Uint8Array(await res.arrayBuffer());
      if (!looksLikeMp3(buf)) continue;
      let bin = "";
      const CHUNK = 0x8000;
      for (let i = 0; i < buf.length; i += CHUNK) bin += String.fromCharCode(...buf.subarray(i, i + CHUNK));
      return btoa(bin);
    } catch {
      // thử nguồn kế tiếp
    }
  }
  return null;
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
    const logoRow = await q1(db, "SELECT * FROM user_logos WHERE user_id = ?", userId);
    const ownedHouseRows = await loadOwnedHouseRows(db, userId);
    const hasHouse = ownedHouseRows.some((g) => ITEMS[g.item_key]?.house);
    const { bonus: houseBonus, houseName } = houseBonusOf(ownedHouseRows);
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
      houseBonus,
      houseName,
      logo: logoRow
        ? { species: logoRow.species, stage: logoRow.stage, bg: logoRow.bg, name: logoRow.name }
        : null,
      inventory: inv.filter((i) => i.qty > 0).map((i) => ({ itemKey: i.item_key, qty: i.qty })),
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
    const ownedHouseRows = await loadOwnedHouseRows(db, userId);
    const { bonus: houseBonus } = houseBonusOf(ownedHouseRows);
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
    const ownedHouseRows = await loadOwnedHouseRows(db, userId);
    const { bonus: houseBonus } = houseBonusOf(ownedHouseRows);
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

  async getCatalog() {
    return {
      items: Object.entries(ITEMS).map(([key, it]) => ({
        key, name: it.name, kind: it.kind, price: it.price, cell: it.cell,
        house: !!it.house, houseBonus: it.houseBonus ?? 0, hunger: it.hunger ?? 0, xp: it.xp ?? 0,
      })),
    };
  },

  async saveLogo(env, args) {
    const db = env.DB;
    const userId = await requireUser(db, args.token);
    const species = str(args.species, 1, 40, "Loài thú");
    if (!SPECIES.includes(species)) throw new Error("Chưa có loài thú này.");
    const stage = Math.trunc(num(args.stage, 1, 3, "Giai đoạn"));
    const bg = str(args.bg, 7, 7, "Màu nền");
    if (!/^#[0-9a-fA-F]{6}$/.test(bg)) throw new Error("Màu nền chưa hợp lệ.");
    const name = str(args.name ?? "", 0, 16, "Tên trên logo").trim();
    await run(
      db,
      `INSERT INTO user_logos (user_id, species, stage, bg, name, updated_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET species = excluded.species, stage = excluded.stage, bg = excluded.bg, name = excluded.name, updated_at = excluded.updated_at`,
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

  async dictSuggest(env, args) {
    const db = env.DB;
    await requireUser(db, args.token);
    const q = str(args.query, 1, 40, "Từ tra").trim();
    // Khóa cache "v2" tách khỏi mọi cache gợi ý cũ (vốn chứa phồn thể,
    // và gợi ý tiếng Việt từng khớp sai theo pinyin) để gợi ý chỉ còn
    // hiện GIẢN THỂ và đi theo đúng nghĩa người dùng gõ.
    const cacheKey = `sug:v2:${q.toLowerCase()}`;
    const cached = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", cacheKey);
    if (cached) {
      try { return { suggestions: JSON.parse(cached.payload) }; } catch { /* lấy lại bên dưới */ }
    }
    let out = [];
    if (HAS_VIET.test(q)) {
      // Gõ tiếng Việt (có dấu): gợi ý theo NGHĨA tiếng Việt — dịch mảnh
      // đang gõ sang chữ Hán giản thể rồi lấy các mục từ của chữ đó làm
      // gợi ý (nướ → nước → 水…).
      const chinese = await aiTranslate(env, q, "vi", "zh-Hans");
      if (chinese && HAS_HAN.test(chinese)) {
        const entries = await fetchHanEntries(env, chinese.trim());
        out = entries.slice(0, 4).map((e) => ({ hanzi: e.hanzi, pinyin: e.pinyin }));
      }
    } else if (HAS_HAN.test(q)) {
      const isWord = q.length > 1;
      const path = (t) => (isWord ? `/words/${encodeURIComponent(t)}` : `/characters/${encodeURIComponent(t)}`);
      let data = await apiGet(path(q));
      if (!data) {
        // API chỉ nhận phồn thể: gõ giản thể (猫, 美国…) thì đổi sang
        // phồn thể rồi tra lại; kết quả đổi về giản thể ở cuối.
        const trad = await toTraditional(env, q);
        if (trad && trad !== q) data = await apiGet(path(trad));
      }
      if (data) {
        const e = charToEntry(data);
        if (e.hanzi) out = [{ hanzi: e.hanzi, pinyin: e.pinyin }];
      }
    } else {
      const data = await apiGet(`/search?q=${encodeURIComponent(q)}&limit=8`);
      if (data) {
        const chars = Array.isArray(data.characters) ? data.characters : [];
        const words = Array.isArray(data.words) ? data.words : [];
        out = [...words, ...chars]
          .map((c) => { const e = charToEntry(c); return { hanzi: e.hanzi, pinyin: e.pinyin }; })
          .filter((s) => s.hanzi)
          .slice(0, 8);
      }
    }
    // API Đài Loan trả chữ phồn thể — đổi tất cả gợi ý sang GIẢN THỂ
    // trước khi cache/hiển thị.
    if (out.length > 0) {
      const converted = [];
      for (const s of out) {
        const simp = await toSimplified(env, s.hanzi);
        converted.push({ hanzi: simp || s.hanzi, pinyin: s.pinyin });
      }
      out = converted;
    }
    await run(db, "INSERT OR IGNORE INTO dict_cache (key, payload, created_at) VALUES (?, ?, ?)", cacheKey, JSON.stringify(out), Date.now());
    return { suggestions: out };
  },

  async dictSearch(env, args) {
    const db = env.DB;
    await requireUser(db, args.token);
    const q = str(args.query, 1, 60, "Từ tra").trim();
    // Khóa cache "simp" tách khỏi cache cũ (hanzi còn là phồn thể) để
    // kết quả tra chỉ còn hiện chữ GIẢN THỂ.
    const cacheKey = `dict:simp:${q.toLowerCase()}`;
    const cached = await q1(db, "SELECT payload FROM dict_cache WHERE key = ?", cacheKey);
    if (cached) {
      try { return { entries: JSON.parse(cached.payload), failed: false }; } catch { /* lấy lại bên dưới */ }
    }
    let raw = [];
    if (HAS_HAN.test(q)) {
      // Chữ Hán (giản thể hay phồn thể đều được): fetchHanEntries tự xử
      // lý việc API chỉ có dữ liệu phồn thể + ghép từ thiếu.
      raw = await fetchHanEntries(env, q);
      if (raw.length === 0) {
        const s = await apiGet(`/search?q=${encodeURIComponent(q)}&limit=10`);
        if (s) raw = (Array.isArray(s.words) ? s.words : []).map(charToEntry).filter((e) => e.hanzi);
      }
    } else if (HAS_VIET.test(q)) {
      // Việt → Trung theo CỤM: cách cũ dịch sang MỘT từ tiếng Anh rồi
      // tìm theo tiếng Anh nên "nước Mỹ" hỏng. Nay dịch thẳng cả cụm
      // sang GIẢN THỂ (tên nước dịch nguyên cụm: "nước Mỹ" → 美国;
      // "nước" → 水), tra chữ Hán đó lấy pinyin + nghĩa chuẩn, rồi gộp
      // thêm kết quả tìm theo tiếng Anh (khử trùng lặp).
      const chineseQuery = (await aiTranslate(env, q, "vi", "zh-Hans")) || "";
      const englishQuery = (await aiTranslate(env, q, "vi", "en")) || q;
      if (chineseQuery && HAS_HAN.test(chineseQuery)) {
        raw.push(...(await fetchHanEntries(env, chineseQuery.trim())));
      }
      const data = await apiGet(`/search?q=${encodeURIComponent(englishQuery)}&limit=10`);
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
      raw = raw.slice(0, 10);
    } else {
      const data = await apiGet(`/search?q=${encodeURIComponent(q)}&limit=10`);
      if (data) {
        const chars = Array.isArray(data.characters) ? data.characters : [];
        const words = Array.isArray(data.words) ? data.words : [];
        raw = [...words, ...chars].map(charToEntry).filter((e) => e.hanzi).slice(0, 10);
      }
    }
    if (raw.length === 0) return { entries: [], failed: true };
    // Làm giàu từng mục: hanzi chính = dạng GIẢN THỂ, nghĩa tiếng Việt
    // dịch từ gloss Anh qua TRANSLATE/AI nếu chủ web đã cấu hình; chưa
    // có dịch vụ dịch thì giữ gloss tiếng Anh (hành vi dự phòng đã ghi
    // trong hướng dẫn triển khai).
    const enriched = [];
    for (const e of raw) {
      const simp = (await toSimplified(env, e.hanzi)) || e.hanzi;
      const vi = e.english ? await aiTranslate(env, e.english, "en", "vi") : null;
      enriched.push({
        hanzi: simp,
        simplified: simp,
        pinyin: e.pinyin,
        vietnamese: vi || e.english,
        english: e.english,
        pos: e.pos,
      });
    }
    await run(db, "INSERT OR IGNORE INTO dict_cache (key, payload, created_at) VALUES (?, ?, ?)", cacheKey, JSON.stringify(enriched), Date.now());
    return { entries: enriched, failed: false };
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
// Kết nối: qua client của @netlify/database (getDatabase — tự chọn
// driver/pooled connection đúng môi trường), xem khối "Kết nối Netlify
// Database" bên dưới để biết thứ tự ưu tiên và cơ chế retry. Kiểm thử
// cục bộ: đặt globalThis.__DAMU_PG_QUERY__ = async (text, params) =>
// ({ rows }) để tiêm một Postgres thật khác (harness dùng PGlite —
// Postgres biên dịch WASM).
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

// ---------------------------------------------------------------------
// Kết nối Netlify Database (Postgres/Neon) — bản sửa lỗi timeout.
//
// Lỗi cũ: adapter tự mở `pg` Pool TCP trực tiếp bằng chuỗi NETLIFY_DB_URL
// mà chủ web dán tay (endpoint TRỰC TIẾP của Neon, sslmode=require).
// Database Neon ngủ khi không dùng; lần kết nối TCP đầu tiên phải đánh
// thức compute nên hay vượt quá connectionTimeoutMillis -> "Connection
// terminated due to connection timeout", và vì request chết ngay ở câu
// query đầu tiên nên bảng không bao giờ được tạo (database 0 bảng).
//
// Cách nối đúng cho Functions (theo tài liệu Netlify Database):
//   1. Ưu tiên client của chính `@netlify/database` — getDatabase() tự
//      chọn driver theo môi trường chạy. Trong Functions, Netlify đặt
//      NETLIFY_DB_DRIVER=serverless và client chạy query qua HTTPS
//      (Neon HTTP driver): không giữ kết nối TCP, không dính timeout
//      đánh thức compute kiểu cũ. Nếu driver là "server" thì .pool của
//      nó là pg.Pool đã được Netlify cấu hình sẵn (pooled endpoint +
//      sslmode nâng lên verify-full).
//   2. getDatabase() không tự cấu hình được (hàm chạy ở chế độ Lambda
//      compatibility / ngoài Netlify) -> gọi lại với connectionString
//      lấy thẳng từ process.env.NETLIFY_DB_URL / DATABASE_URL.
//   3. Vẫn không được -> pg.Pool tự dựng làm phương án cuối, nhưng
//      chuỗi nối được chuẩn hoá trước: host Neon trực tiếp được đổi
//      sang endpoint POOLED (-pooler) và sslmode=require được nâng
//      thành verify-full như chính @netlify/database vẫn làm.
// Mọi query đều qua withRetry: lỗi kết nối tạm thời (timeout, reset,
// compute đang thức dậy 57P03, fetch lỗi) được thử lại tối đa 4 lần
// với backoff tăng dần, tổng thời gian chờ vẫn nằm trong giới hạn của
// một Function invocation.
// ---------------------------------------------------------------------

const TRANSIENT_DB_ERROR =
  /timeout|timed out|connection terminated|connection reset|econnreset|econnrefused|econnaborted|socket hang up|fetch failed|network|57P03|cannot_connect_now|server is not ready|cold start|waking up/i;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry(fn) {
  const delays = [350, 900, 1800];
  let lastError = null;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      const msg = `${e?.code ?? ""} ${e instanceof Error ? e.message : String(e)}`;
      if (attempt === delays.length || !TRANSIENT_DB_ERROR.test(msg)) throw e;
      await sleep(delays[attempt]);
    }
  }
  throw lastError;
}

/** Chuẩn hoá chuỗi nối cho pg.Pool tự dựng: pooled endpoint + SSL rõ ràng. */
function normalizeConnectionString(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }
  // Neon: endpoint trực tiếp (ep-xxx.<region>.aws.neon.tech) -> pooled
  // (ep-xxx-pooler.<region>.aws.neon.tech). Functions chạy ngắn hạn
  // nên luôn nối qua pooler, tránh tranh chấp giới hạn kết nối trực tiếp.
  if (url.hostname.endsWith(".neon.tech") && !url.hostname.includes("-pooler")) {
    url.hostname = url.hostname.replace(/^([^.]+)/, "$1-pooler");
  }
  const sslMode = url.searchParams.get("sslmode");
  if (sslMode === "require" || sslMode === "prefer" || sslMode === "verify-ca") {
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}

function envConnectionString() {
  return process.env.NETLIFY_DB_URL || process.env.DATABASE_URL || "";
}

const DB_MISSING_MESSAGE =
  "Máy chủ chưa nhận được cơ sở dữ liệu Netlify Database (biến NETLIFY_DB_URL chưa được cấp). " +
  "Chủ web deploy lại gói damu mới nhất — Netlify tự tạo database khi thấy gói " +
  "@netlify/database trong gói — rồi thử lại nhé.";

let rawQueryFn = null;
function buildRawQueryFn() {
  // (1) Client chính thức của @netlify/database.
  const attempts = [undefined];
  const cs = envConnectionString();
  if (cs) attempts.push({ connectionString: cs });
  for (const opts of attempts) {
    try {
      const db = opts ? getDatabase(opts) : getDatabase();
      if (db && db.driver === "serverless" && db.httpClient) {
        // Neon HTTP driver: mỗi query là một HTTPS request, .query()
        // mặc định trả thẳng mảng rows.
        const http = db.httpClient;
        return async (text, params) => {
          const res = await http.query(text, params ?? []);
          const rows = Array.isArray(res) ? res : (res?.rows ?? []);
          return { rows };
        };
      }
      if (db && db.pool && typeof db.pool.query === "function") {
        const pool = db.pool;
        if (typeof pool.on === "function") pool.on("error", () => {});
        return async (text, params) => {
          const res = await pool.query(text, params);
          return { rows: res.rows };
        };
      }
    } catch {
      // thử phương án tiếp theo
    }
  }
  // (2) pg.Pool tự dựng với chuỗi nối đã chuẩn hoá (pooled + SSL).
  if (!cs) throw new Error(DB_MISSING_MESSAGE);
  const pool = new Pool({
    connectionString: normalizeConnectionString(cs),
    max: 3,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 8000,
  });
  pool.on("error", () => {});
  return async (text, params) => {
    const res = await pool.query(text, params);
    return { rows: res.rows };
  };
}

function productionQuery() {
  if (!rawQueryFn) rawQueryFn = buildRawQueryFn();
  const raw = rawQueryFn;
  return (text, params) => withRetry(() => raw(text, params));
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
          source: sourceLang,
          target: targetLang,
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

