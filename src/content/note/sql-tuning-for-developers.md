---
title: "SQL Tuning for Developers: Tối Ưu Hóa Truy Vấn Hiệu Quả"
description: "Tổng hợp slide buổi chia sẻ ~60 phút về 14 kỹ thuật tối ưu hóa truy vấn SQL (SQL Server, áp dụng chung cho Oracle, MySQL, PostgreSQL), kèm ví dụ trước/sau và demo giảm thời gian thực thi từ 11.25s xuống 0.12s."
publishDate: "2026-12-29T16:15:47+07:00"
category: "SQL"
---

Truy vấn SQL chậm là một trong những nguyên nhân phổ biến nhất khiến ứng dụng web ì ạch, tốn tài nguyên server và làm giảm trải nghiệm người dùng. Note này tổng hợp toàn bộ nội dung buổi chia sẻ **SQL Tuning for Developers** (~60 phút) với 14 keypoint thực tế: từ cách đọc *Execution Plan*, đánh *Index* đúng chỗ, tránh các bẫy thường gặp (`YEAR()`, `UPPER()`, *Scalar-Valued Function*, `LEFT JOIN + IS NOT NULL`) đến giám sát hiệu suất bằng *DMVs* và một case demo giảm thời gian chạy từ **11.25s xuống còn 0.12s**. Dù ví dụ minh hoạ viết cho Microsoft SQL Server, phần lớn nguyên lý đều áp dụng tốt cho Oracle, MySQL và PostgreSQL.

> **Tài liệu gốc:** [Tải slide PDF: SQL Tuning for Developers (9.7 MB)](/notes/sql-tuning-for-developers.pdf)

## Tổng quan & Agenda

- **Mục tiêu:** Hiểu và áp dụng các kỹ thuật tối ưu hóa truy vấn SQL.
- **Đối tượng:** Lập trình viên muốn cải thiện hiệu suất ứng dụng.
- **Thời lượng:** ~60 phút.

| Phần | Nội dung | Thời lượng |
| :--- | :--- | :--- |
| 1. Giới thiệu | Tầm quan trọng của SQL Tuning trong phát triển ứng dụng | 5 phút (8%) |
| 2. 14 Keypoint | Các nguyên lý và kỹ thuật tối ưu hóa truy vấn SQL | 40 phút (67%) |
| 3. Demo | Phân tích và cải thiện truy vấn chậm thực tế | 15 phút (25%) |
| 4. Hỏi đáp | Chia sẻ thắc mắc và tình huống thực tế | 5–10 phút |

```mermaid
pie showData
    title Phân bổ thời gian buổi chia sẻ (phút)
    "Giới thiệu" : 5
    "14 Keypoint" : 40
    "Demo thực tế" : 15
    "Hỏi đáp" : 7
```

## Tại sao cần SQL Tuning?

> "Các ứng dụng thường được tối ưu tới 80% chỉ nhờ cải thiện truy vấn SQL."

**Câu chuyện thực tế:** Một ứng dụng web có trang dashboard mất **15 giây** để tải vì truy vấn `JOIN` nhiều bảng nhưng thiếu chỉ mục. Sau khi thêm index và refactor lại query, thời gian giảm xuống chỉ còn **2 giây**, vừa tăng hiệu suất, giảm tải CPU/server, tiết kiệm chi phí hạ tầng, vừa mang lại trải nghiệm mượt mà hơn.

```mermaid
xychart-beta
    title "So sánh hiệu suất trước và sau tối ưu (giây)"
    x-axis ["Tải trang", "Xử lý form", "Báo cáo", "Export dữ liệu"]
    y-axis "Thời gian (giây)" 0 --> 25
    bar [15, 8, 23, 12]
    bar [2, 1.5, 3, 2.5]
```

---

## 14 Keypoint về SQL Tuning

### Keypoint 1: Hiểu cách cơ sở dữ liệu xử lý truy vấn

```mermaid
flowchart TD
    Q["SQL Query"] --> P["Parser"]
    P --> O["Query Optimizer"]
    O --> EP["Create Execution Plan"]
    EP --> TS["Table Scan"]
    EP --> ISK["Index Seek"]
    EP --> ISC["Index Scan"]
    EP --> JN["Join Operations"]
    TS --> EX["Execute Query"]
    ISK --> EX
    ISC --> EX
    JN --> EX
```

**Cách xem Execution Plan:**
- **SQL Server:** `SET SHOWPLAN_ALL ON` hoặc nhấn `CTRL+M` trong SSMS.
- **MySQL / PostgreSQL:** `EXPLAIN [ANALYZE] SELECT ...`

```sql
-- Trước: Table Scan (duyệt toàn bộ bảng orders)
SELECT id, date FROM orders WHERE customer_id = 100;

-- Sau: Thêm index để chuyển sang Index Seek
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
SELECT id, date FROM orders WHERE customer_id = 100;
```

| Phương pháp | Hiệu suất | Khi nào dùng |
| :--- | :--- | :--- |
| **Table Scan** | Kém với dữ liệu lớn | Khi cần đọc hầu hết dữ liệu |
| **Index Seek** | Nhanh với mọi kích thước | Khi lọc một tập nhỏ dữ liệu |

---

### Keypoint 2: Phân tích hiệu suất truy vấn

Luôn **đo lường trước khi tối ưu** dựa trên 4 chỉ số chính: *CPU Time*, *Elapsed Time*, *Logical Reads*, và *Physical Reads*.

```sql
-- SQL Server
SET STATISTICS TIME ON;
SET STATISTICS IO ON;
GO
SELECT * FROM orders;
GO

-- PostgreSQL / MySQL
EXPLAIN ANALYZE SELECT * FROM orders;
```

Các phép toán tốn kém cần để ý: **Table Scan**, **Sort**, **Hash Match**, **RID Lookup**.

**Ví dụ cải thiện (bỏ hàm `YEAR()`):**

```sql
-- Trước: Table Scan (logical reads: 15,620 | CPU: 1,453 ms | elapsed: 1,758 ms)
SELECT * FROM orders
WHERE YEAR(date) = 2023;

-- Sau: Index Seek (logical reads: 352 | CPU: 187 ms | elapsed: 204 ms)
SELECT * FROM orders
WHERE date BETWEEN '2023-01-01' AND '2023-12-31';
```

```mermaid
xychart-beta
    title "So sánh thời gian chạy: YEAR(date) vs BETWEEN (ms)"
    x-axis ["CPU Time (ms)", "Elapsed Time (ms)"]
    y-axis "ms" 0 --> 2000
    bar [1453, 1758]
    bar [187, 204]
```

---

### Keypoint 3: Tối ưu chỉ mục (Index)

Các trường hợp nên cân nhắc tạo index (cấu trúc B-tree):
- **WHERE:** Cột xuất hiện trong điều kiện lọc (`WHERE customer_id = 100`).
- **JOIN:** Cột dùng để kết nối bảng (`ON orders.customer_id = customers.id`).
- **GROUP BY:** Cột dùng để nhóm dữ liệu (`GROUP BY product_category`).
- **ORDER BY:** Cột dùng để sắp xếp (`ORDER BY created_date DESC`).

**Cấu trúc B-tree của Index:**

```mermaid
flowchart TD
    R["Root (25, 75)"] --> N1["(10, 20)"]
    R --> N2["(40, 60)"]
    R --> N3["(80, 90)"]
    N1 --> L1["(5, 8)"]
    N1 --> L2["(12, 15, 18)"]
    N1 --> L3["(22, 24)"]
    N2 --> L4["(30, 35)"]
    N2 --> L5["(45, 50, 55)"]
    N2 --> L6["(65, 70)"]
    N3 --> L7["(76, 78)"]
    N3 --> L8["(82, 85, 88)"]
    N3 --> L9["(92, 95, 98)"]
```

**Covering Index** chứa tất cả cột cần truy xuất để tránh truy cập ngược lại bảng gốc:

```sql
-- Trước: Table Scan trên bảng transactions (logical reads: 12,500)
SELECT id, value FROM transactions
WHERE order_id = 3175 AND transaction_date >= '2023-01-01';

-- Sau: Covering Index + Index Seek (logical reads: 4)
CREATE INDEX idx_transactions_order_id_date
ON transactions(order_id, transaction_date) INCLUDE(value);

SELECT id, value FROM transactions
WHERE order_id = 3175 AND transaction_date >= '2023-01-01';
```

> **Lưu ý:** Quá nhiều chỉ mục sẽ làm chậm `INSERT`/`UPDATE` và tốn dung lượng lưu trữ. Luôn cân bằng giữa hiệu suất đọc và ghi.

---

### Keypoint 4: Giảm độ phức tạp truy vấn

1. **Tránh `SELECT *`:** Chỉ lấy cột thực sự cần để giảm dữ liệu qua network, tận dụng covering index và tiết kiệm bộ nhớ.
2. **Giảm JOIN thừa:** Mỗi JOIN làm tăng độ phức tạp của Execution Plan; kiểm tra lại `LEFT JOIN` không cần thiết và tránh *Cartesian Product*.
3. **Dùng CTE / Bảng tạm:** Chia nhỏ truy vấn phức tạp cho dễ đọc và giúp optimizer xử lý từng phần rõ ràng hơn.

---

### Keypoint 5: Đẩy điều kiện lọc sớm

- **`WHERE`:** Lọc **trước** khi `JOIN` và `GROUP BY` (luôn ưu tiên).
- **`HAVING`:** Lọc **sau** khi `GROUP BY` (chỉ dùng cho điều kiện trên kết quả tổng hợp).

```mermaid
flowchart TD
    S1["1. Bảng gốc (1,000,000 dòng)"] --> S2["2. Lọc sớm WHERE"]
    S2 --> S3["3. Kết quả lọc (10,000 dòng)"]
    S3 --> S4["4. JOIN (xử lý ít dữ liệu)"]
    S4 --> S5["5. GROUP BY (tính toán nhóm)"]
    S5 --> S6["6. Lọc sau HAVING (kém hiệu quả nếu lọc muộn)"]
    S6 --> S7["7. Kết quả cuối (500 dòng)"]
```

```sql
-- Trước: Lọc muộn trong HAVING (~1,250,000 dòng trung gian)
SELECT o.id AS order_id, SUM(od.quantity) AS total_quantity
FROM orders o
JOIN order_details od ON o.id = od.order_id
GROUP BY o.id, o.date
HAVING SUM(od.quantity) > 100 AND o.date >= '2023-01-01';

-- Sau: Lọc sớm trong WHERE (~15,000 dòng trung gian)
SELECT o.id, SUM(od.quantity) AS total_quantity
FROM orders o
JOIN order_details od ON o.id = od.order_id
WHERE o.date >= '2023-01-01'
GROUP BY o.id
HAVING SUM(od.quantity) > 100;
```

---

### Keypoint 6: Tránh hàm trên cột trong `WHERE`

Các hàm như `YEAR()`, `MONTH()`, `DATEPART()`, `CONVERT()`, `UPPER()`, `LOWER()`, `SUBSTRING()`, `CHARINDEX()` buộc database phải tính toán trên từng dòng và ngăn sử dụng index (gây **Table Scan**).

```sql
-- Ví dụ 1: Không dùng UPPER()
-- Chậm: WHERE UPPER(name) = 'JOHN DOE'
SELECT * FROM customers
WHERE name COLLATE SQL_Latin1_General_CP1_CI_AS = 'John Doe';

-- Ví dụ 2: Không dùng YEAR()
-- Chậm: WHERE YEAR(date) = 2023
SELECT * FROM orders
WHERE date BETWEEN '2023-01-01' AND '2023-12-31';
```

**Giải pháp thay thế:** Tạo *computed column* có đánh chỉ mục, dùng điều kiện khoảng (`BETWEEN`), dùng `COLLATE` cho so sánh không phân biệt hoa thường, hoặc *full-text index* cho tìm kiếm văn bản phức tạp.

---

### Keypoint 7: Sử dụng Bảng Tạm / CTE hiệu quả

- **Dữ liệu nhỏ, dùng 1 lần → CTE:** Cải thiện khả năng đọc code, phạm vi trong một truy vấn nhưng không lưu kết quả trực tiếp và không đánh index được.
- **Dữ liệu lớn, dùng lại nhiều lần → Bảng tạm (`#temp`) + Index:** Lưu kết quả trung gian, tránh tính toán lặp lại và có thể tạo chỉ mục để tăng tốc các bước `JOIN`/`GROUP BY`.

```mermaid
flowchart TD
    START{"Khối lượng dữ liệu?"}
    START -->|"Nhỏ"| REUSE{"Sử dụng lại?"}
    START -->|"Lớn"| TEMP["Bảng tạm (#temp) + chỉ mục"]
    REUSE -->|"Một lần"| CTE["Dùng CTE"]
    REUSE -->|"Nhiều lần"| TEMP
```

> **Lưu ý:** Bảng tạm gây tải lên `tempdb`, chỉ nên dùng khi tập dữ liệu trung gian lớn và cần tái sử dụng.

---

### Keypoint 8: Tối ưu phép tổng hợp (`GROUP BY` / `ORDER BY`)

- Tạo index theo đúng **thứ tự cột** của `GROUP BY` và **chiều sắp xếp** (`ASC`/`DESC`) của `ORDER BY`.
- Giới hạn kết quả bằng `TOP`/`LIMIT` và lọc dữ liệu trước khi sắp xếp.
- **Thay `ROW_NUMBER()` bằng `OUTER APPLY` / `TOP 1`** khi chỉ cần lấy dòng đầu tiên của mỗi nhóm:

```sql
-- Trước: Phải sort toàn bộ mỗi partition
SELECT id, transaction_date FROM (
  SELECT id, t.transaction_date,
    ROW_NUMBER() OVER (PARTITION BY id ORDER BY transaction_date DESC) AS rn
  FROM transactions AS t
) t WHERE rn = 1;

-- Sau: Index Seek lấy đúng dòng đầu tiên mỗi partition
SELECT t1.id, t2.transaction_date
FROM (SELECT DISTINCT id FROM transactions) AS t1
OUTER APPLY (
  SELECT TOP 1 transaction_date
  FROM transactions AS t2
  WHERE t2.id = t1.id
  ORDER BY t2.transaction_date DESC
) AS t2
ORDER BY t1.id;
```

Với ví dụ `GROUP BY category_id, product_type` kèm covering index `(category_id, product_type, price DESC) INCLUDE (units_in_stock)`, thời gian giảm từ **850 ms → 120 ms** và logical reads từ **3,200 → 420**.

---

### Keypoint 9: Tránh Scalar-Valued Function (SVF)

Gọi SVF trong `SELECT` hoặc `WHERE` khiến database thực thi **từng dòng một** (1,000 dòng = 1,000 lần gọi hàm), optimizer không "nhìn thấy" bên trong hàm và tốn chi phí chuyển ngữ cảnh.

```mermaid
flowchart LR
    MAIN["Truy vấn chính"] --> LOOP{"Lặp lại (Dòng 1..N)"}
    LOOP --> SVF["Gọi SVF"]
    SVF --> DB["Database"]
```

```sql
-- Trước: Gọi dbo.GetTotalValue(id) lặp lại cho từng dòng
SELECT id, dbo.GetTotalValue(id) AS total_value
FROM transactions;

-- Sau: Gom nhóm 1 lần bằng CTE rồi LEFT JOIN
WITH CTE AS (
  SELECT id, SUM(value) AS total_value
  FROM transactions
  GROUP BY id
)
SELECT t1.id, c.total_value
FROM transactions t1
LEFT JOIN CTE c ON t1.id = c.id;
```

**Giải pháp thay thế:** *Inline Table-Valued Function*, *CTE/Subquery + JOIN*, hoặc `CROSS`/`OUTER APPLY`.

---

### Keypoint 10: Sử dụng Materialized View (Indexed View)

Lưu trữ vật lý kết quả tổng hợp (`SUM`, `COUNT`, `AVG`) để truy xuất trực tiếp thay vì tính lại mỗi lần chạy báo cáo/dashboard.

```mermaid
flowchart TD
    RAW["Bảng gốc (dữ liệu thô)"] --> CALC["Tính toán 1 lần (GROUP BY, SUM, COUNT)"]
    CALC --> IV["Indexed View (lưu vật lý)"]
    Q1["Truy vấn 1"] --> IV
    Q2["Truy vấn 2"] --> IV
    Q3["Truy vấn 3"] --> IV
```

```sql
CREATE VIEW dbo.vw_TotalValue
WITH SCHEMABINDING
AS
  SELECT id, SUM(value) AS total_value, COUNT_BIG(*) AS cnt
  FROM dbo.transactions
  GROUP BY id;
GO

CREATE UNIQUE CLUSTERED INDEX idx_vw_TotalValue
ON dbo.vw_TotalValue(id);

SELECT id, total_value FROM dbo.vw_TotalValue;
```

- Trong SQL Server gọi là **Indexed View**; trong Oracle/PostgreSQL gọi là **Materialized View**.
- **Hạn chế:** Tốn chi phí cập nhật khi dữ liệu gốc thay đổi, tốn thêm dung lượng lưu trữ; SQL Server không cho phép `LEFT JOIN`, `NOT`, `OR`, `CASE` trong indexed view.

---

### Keypoint 11: Tối ưu JOIN

- Đảm bảo có index trên các cột tham gia `JOIN`, hạn chế JOIN quá nhiều bảng và sắp xếp thứ tự JOIN để lọc sớm nhất có thể.
- **Không dùng `LEFT JOIN` kèm `WHERE right.id IS NOT NULL`**. Nếu chỉ cần các dòng khớp nhau, hãy dùng `INNER JOIN`.

| Loại JOIN | Thời gian | Logical Reads | Phù hợp khi |
| :--- | ---: | ---: | :--- |
| **INNER JOIN** | 250 ms | 840 | Cần dữ liệu khớp ở cả hai bảng |
| **LEFT JOIN** | 650 ms | 1,580 | Cần giữ lại mọi dòng bảng trái |
| **LEFT JOIN + IS NOT NULL** | 720 ms | 1,620 | Mâu thuẫn logic, nên tránh |

```mermaid
xychart-beta
    title "So sánh thời gian thực thi theo loại JOIN (ms)"
    x-axis ["INNER JOIN", "LEFT JOIN", "LEFT JOIN + IS NOT NULL"]
    y-axis "ms" 0 --> 800
    bar [250, 650, 720]
```

---

### Keypoint 12: Sử dụng Stored Procedure

- **Hiệu suất:** Cache execution plan sau lần biên dịch đầu tiên, giảm traffic mạng.
- **Bảo mật:** Phòng chống SQL Injection khi truyền tham số, kiểm soát quyền truy cập tốt hơn.
- **Bảo trì & Batching:** Tập trung business logic một chỗ, dễ bọc transaction và `TRY/CATCH`, giảm round-trip client–server.

```mermaid
flowchart TD
    CALL["Gọi Stored Procedure"] --> HIT{"Đã có Execution Plan cache?"}
    HIT -->|"Có"| REUSE["Dùng Plan đã cache"]
    HIT -->|"Không"| COMP["Biên dịch & tạo Plan mới"]
    COMP --> SAVE["Cache Execution Plan"]
    REUSE --> RUN["Thực thi Stored Procedure"]
    SAVE --> RUN
```

```sql
CREATE PROCEDURE GetRecentOrders
AS
BEGIN
  SELECT id, date
  FROM orders
  WHERE date >= '2023-01-01';
END;

EXEC GetRecentOrders;
```

---

### Keypoint 13: Theo dõi hiệu suất chủ động (DMVs & Statistics)

Các DMV hữu ích trong SQL Server:
- Hiệu năng truy vấn: `sys.dm_exec_query_stats`
- Bộ nhớ: `sys.dm_os_memory_clerks`
- Index sử dụng: `sys.dm_db_index_usage_stats` (và missing indexes `sys.dm_db_missing_index_*`)
- I/O: `sys.dm_io_virtual_file_stats`

**Top 10 truy vấn chậm nhất theo CPU:**

```sql
;WITH TopCPUQueries AS (
  SELECT TOP 10
    qs.sql_handle,
    qs.plan_handle,
    qs.statement_start_offset,
    qs.statement_end_offset,
    qs.total_worker_time,
    qs.execution_count,
    qs.total_logical_reads,
    qs.total_elapsed_time,
    qs.total_worker_time / qs.execution_count AS avg_cpu_time
  FROM sys.dm_exec_query_stats AS qs
  WHERE qs.execution_count > 0
  ORDER BY avg_cpu_time DESC
)
SELECT
  t.avg_cpu_time,
  SUBSTRING(qt.text, (t.statement_start_offset/2) + 1,
    ((CASE t.statement_end_offset
      WHEN -1 THEN DATALENGTH(qt.text)
      ELSE t.statement_end_offset
    END - t.statement_start_offset)/2) + 1) AS query_text,
  t.execution_count,
  t.total_logical_reads / t.execution_count AS avg_logical_reads,
  t.total_elapsed_time / t.execution_count AS avg_elapsed_time,
  qp.query_plan
FROM TopCPUQueries t
CROSS APPLY sys.dm_exec_sql_text(t.sql_handle) AS qt
CROSS APPLY sys.dm_exec_query_plan(t.plan_handle) AS qp;
```

**Cập nhật thống kê định kỳ** (khi dữ liệu thay đổi ~20%):

```sql
UPDATE STATISTICS TableName;
-- Hoặc toàn bộ database
EXEC sp_updatestats;
```

Kết hợp **Query Store** (SQL Server 2016+), **Extended Events / SQL Agent** để đặt cảnh báo truy vấn chậm (ví dụ > 30s) và theo dõi *index fragmentation*.

---

### Keypoint 14: Thực hành từ ví dụ thực tế

Tình huống: Dashboard hiển thị đơn hàng gần đây của khách hàng VIP.
- **Trước (~12.5 giây):** Dùng `YEAR(o.date)`, `UPPER(c.name)`, thiếu index, subquery lặp. CPU: 12,250 ms | Logical reads: 125,780 | Physical reads: 840.
- **Sau (~0.8 giây):** Tạo covering index trên `orders`, `customers`, `order_details`, `transactions`; thay `YEAR()` bằng `BETWEEN`; bỏ hàm `UPPER()`; tách lọc bằng các CTE rồi `INNER JOIN`.
- **Kết quả:** CPU **780 ms (-94%)**, Logical reads **3,240 (-97%)**, Physical reads **12 (-99%)**, số dòng trả về giữ nguyên (2,463 dòng).

---

## Demo: Tối ưu truy vấn chậm

### Trước tối ưu (11.25 giây)

```sql
SELECT *
FROM orders o
JOIN customers c ON o.customer_id = c.id
JOIN order_details od ON o.id = od.order_id
WHERE YEAR(o.date) = 2023
  AND UPPER(c.name) LIKE '%c%'
  AND EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.order_id = o.id AND t.value > 10
  )
  AND o.id IN (
    SELECT order_id FROM order_details
    WHERE quantity > 5
  );
```

Bottleneck: **2 Table Scan** (`orders` 55%, `customers` 25%), hàm `YEAR()` & `UPPER()` chặn index, thiếu index cho cột join và dùng `SELECT *`.

### Sau tối ưu (0.12 giây)

```sql
-- Bước 1: Tạo chỉ mục
CREATE INDEX idx_orders_date ON orders(date);
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_customers_name ON customers(name);

-- Bước 2: Viết lại truy vấn (thực tế nên liệt kê cột cụ thể thay vì *)
SELECT o.id, o.date, c.name, od.product_id, od.quantity
FROM orders o
INNER JOIN customers c ON o.customer_id = c.id
INNER JOIN order_details od ON o.id = od.order_id
WHERE o.date >= '2023-01-01' AND o.date < '2024-01-01'
  AND c.name LIKE '%[Cc]%'
  AND EXISTS (
    SELECT 1 FROM transactions t
    WHERE t.order_id = o.id AND t.value > 10
  )
  AND EXISTS (
    SELECT 1 FROM order_details od2
    WHERE od2.order_id = o.id AND od2.quantity > 5
  );
```

### So sánh kết quả

| Chỉ số | Trước | Sau | Cải thiện |
| :--- | ---: | ---: | ---: |
| Table Scan | 2 | 0 | 100% |
| CPU Time | 7,890 ms | 95 ms | -99% |
| Elapsed Time | 11,250 ms | 120 ms | -99% |
| Logical Reads | 15,620 | 12 | -99.9% |
| Physical Reads | 280 | 0 | -100% |
| Dòng đọc từ disk | ~1.05M | 12 | 99.999% |

```mermaid
flowchart LR
    subgraph B["Trước tối ưu (11.25s)"]
        B1["Table Scan: orders (55%)"] --> B2["Nested Loops (20%)"]
        B2 --> B3["Table Scan: customers (25%)"]
    end
    subgraph A["Sau tối ưu (0.12s)"]
        A1["Index Seek: customers (15%)"] --> A3["Merge Join (65%)"]
        A2["Index Seek: orders (20%)"] --> A3
    end
```

## Kết luận

```mermaid
xychart-beta
    title "Cải thiện tổng thể sau khi tối ưu SQL"
    x-axis ["Thời gian (giây)", "CPU Usage (%)", "I/O (%)", "Memory (%)"]
    y-axis "Giá trị" 0 --> 105
    bar [15, 80, 100, 75]
    bar [2, 20, 15, 25]
```

- Giảm thời gian thực thi từ **15 giây xuống 2 giây**.
- Tăng khả năng xử lý đồng thời lên tới **400%**.
- Giảm tải CPU server từ **80% xuống 20%**.
- Cải thiện đáng kể trải nghiệm người dùng và hoãn việc nâng cấp phần cứng tốn kém.

---

## Hỏi đáp & Tài liệu tham khảo

**Các tình huống thường gặp:**
- Dự án có hàng trăm bảng thì bắt đầu xác định index từ đâu?
- Làm sao cân bằng hiệu suất đọc/ghi khi thêm chỉ mục?
- Khi gặp một truy vấn chậm, điều gì quan trọng nhất cần làm trước tiên (Execution Plan hay DMVs)?

> **Mẹo thực hành:** Có thể dùng ChatGPT / Gemini hỗ trợ phân tích *Execution Plan*. Nhớ mô tả kèm schema các bảng liên quan và khối lượng dữ liệu. *"Một tấn lý thuyết không bằng một giờ thực hành."*

- [SQL Server Query Performance Tuning (Grant Fritchey)](https://www.redgate.com/books/sql-server-query-performance-tuning)
- [PostgreSQL Documentation: Performance Tips](https://www.postgresql.org/docs/current/performance-tips.html)
- [MySQL Documentation: Optimization](https://dev.mysql.com/doc/refman/8.0/en/optimization.html)
- [Pluralsight: SQL Server Performance Tuning](https://www.pluralsight.com/courses/sql-server-performance-tuning)
