---
title: "Tổng Hợp Kiến Thức về RAG (Retrieval-Augmented Generation)"
description: "Pipeline RAG- Các biến thể: Naive, Rerank, Multimodal, Graph, Hybrid, Agentic (Router & Multi-Agent)- So sánh và Use case thực tế"
publishDate: "2025-05-25"
tags: ["ai", "rag", "agent", "agentic"]
---

Mặc dù bài viết dưới đây tập trung vào các kỹ thuật RAG. Tuy nhiên mình vẫn muốn khái quát lại về bản chất của RAG.  
### RAG thực sự là gì? 

Các mô hình ngôn ngữ lớn (LLM) thường thiếu thông tin cập nhật hoặc dữ liệu chuyên biệt. Có hai lý do chính:

- **Giới hạn thời gian của dữ liệu huấn luyện**: Các mô hình này được huấn luyện trên dữ liệu chỉ đến một thời điểm nhất định, dẫn đến việc kiến thức của chúng bị giới hạn. Các công cụ tìm kiếm AI như Perplexity hay Yaddle.ai sử dụng kết quả tìm kiếm theo thời gian thực để bổ sung thông tin mới nhất cho LLM.
- **Nhu cầu về dữ liệu độc quyền**: Nhiều ứng dụng, đặc biệt trong doanh nghiệp, yêu cầu sử dụng dữ liệu nội bộ hoặc độc quyền. Ví dụ, tại Dropbox, chúng tôi đang phát triển Dash để tích hợp dữ liệu của công ty vào bối cảnh của LLM.
### Vậy RAG là gì?

RAG (Retrieval-Augmented Generation) là phương pháp giúp mô hình ngôn ngữ sử dụng thông tin từ nguồn bên ngoài mà nó không được huấn luyện trước đó. Khi bạn lấy nội dung từ một nguồn bên ngoài và đưa vào lời nhắc (prompt), đó chính là RAG.

Về bản chất, RAG có nghĩa là giúp một mô hình ngôn ngữ có bối cảnh mà nó không được đào tạo. Khi bạn truy xuất nội dung từ một nguồn bên ngoài và đưa vào lời nhắc, đó là RAG. **Nó không quy định cách bạn truy xuất dữ liệu**. Có thể thông qua tìm kiếm vectơ, tìm kiếm từ khóa, truy vấn đồ thị, truy xuất từ nguồn khác máy chủ MCP, tác nhân tìm kiếm hoặc kết hợp tất cả những điều đó.

![RAG for LLM](https://i.ibb.co/pHZ41J5/llm-rag.png)

---

## 1. Kiến trúc tổng quát của RAG

RAG = Retrieval + Generation
- Retrieval (Truy xuất): Lấy thông tin liên quan từ kho tri thức (của doanh nghiệp, ứng dụng…)
- Generation (Sinh): Truyền thông tin vừa truy xuất vào LLM để sinh ra câu trả lời có ngữ cảnh.

```mermaid
flowchart TD
    U["User"] --> P["LLM (Prompt)"]
    P --> R["Retriever"]
    DB[("Embedding DB (Vector Store)")] -->|"Truy vấn"| R
    R --> RR["Reranker (Optional)"]
    RR --> TK["Top-K Documents"]
    TK --> GEN["LLM Generate"]
```

**Các công cụ phổ biến khi xây dựng RAG**:

| Mục đích     | Công cụ                                     |
|--------------|---------------------------------------------|
| Embedding    | OpenAI, Cohere, HuggingFace models          |
| Vector Store | FAISS, Pinecone, Weaviate, Qdrant, PGvector |
| LLM Backend  | OpenAI GPT, Claude, Mistral, Gemini...      |
| Framework    | LangChain, LlamaIndex, Agno                 |

**Tóm lược luồng xử lý chính**:
```mermaid
flowchart LR
    P["User Prompt"] --> E["Embedding"]
    E --> V[("Vector DB")]
    V --> D["Top-K Docs"]
    P --> A["Augmented Prompt (Prompt + Docs)"]
    D --> A
    A --> L["LLM Inference"]
    L --> O["Generated Answer"]
```
---

## 2. Các mô hình RAG

| Loại mô hình         | Mô tả                                                                 | Use Case                                                        |
|----------------------|----------------------------------------------------------------------|------------------------------------------------------------------|
| **Naive RAG**         | Truy vấn tài liệu và nhét trực tiếp vào prompt.                      | Hệ thống hỏi đáp đơn giản.                                      |
| **Retrieve-and-Rerank** | Sau khi retrieve, rerank để chọn tài liệu tốt nhất.                  | Legal QA, tài liệu có nhiều đoạn gần giống nhau.                |
| **Multimodal RAG**     | Tài liệu truy xuất có thể là hình ảnh, audio,...                    | Hỏi đáp y tế, RAG từ video hoặc hình ảnh                         |
| **Graph RAG**          | Sử dụng Graph Database để model hóa mối quan hệ giữa dữ kiện.       | Research assistant, báo cáo có cấu trúc phức tạp                 |
| **Hybrid RAG**         | Kết hợp symbolic search (keyword) và semantic search (vector).      | Search trên dữ liệu đa dạng, không đồng nhất.                   |
| **Agentic RAG (Router)** | Dựa trên nội dung truy vấn, route đến từng RAG agent chuyên biệt. | Chatbot đa miền (y tế, luật, giáo dục)                          |
| **Agentic RAG (Multi-Agent)** | Nhiều agent truy vấn song song, hợp nhất kết quả.             | Trợ lý cá nhân hoặc hệ thống QA tổng hợp nhiều nguồn.            |


**Sơ đồ kiến trúc các biến thể RAG (Truy xuất cốt lõi):**

```mermaid
flowchart LR
    Q["User Query"] --> E["Query Embedding"]
    E --> V1["1. Naive RAG: Vector DB -> Top-K"]
    E --> V2["2. Rerank: Vector DB -> Top-N -> Reranker -> Top-K"]
    E --> V3["3. Multimodal: Vector DB -> Text & Images"]
    E --> V4["4. Graph RAG: Graph DB -> Hop Traversal"]
    E --> V5["5. Hybrid: Vector DB + BM25 -> Merge & Dedup"]
    V1 --> LLM["Augmented Prompt -> LLM"]
    V2 --> LLM
    V3 --> LLM
    V4 --> LLM
    V5 --> LLM
```

**Sơ đồ kiến trúc Agentic RAG (Router & Multi-Agent):**

```mermaid
flowchart LR
    Q["User Query"] --> R["6. Query Router"]
    R -->|"Domain A / B / C"| DBX[("Vector DB chuyên biệt")]
    DBX --> L1["Prompt -> LLM"]

    Q --> MA["7. Master Agent"]
    MA --> A1["Retriever Agent -> Top Docs"]
    MA --> A2["Filter Agent -> Valid Docs"]
    A1 --> A3["Synthesizer Agent"]
    A2 --> A3
    A3 --> L2["Final Prompt -> LLM"]
```

---

## 3. Re-ranking trong RAG

Re-ranking là kỹ thuật xếp hạng lại danh sách các tài liệu (hoặc câu trả lời, kết quả tìm kiếm…) đã được truy xuất (retrieved) từ một hệ thống tìm kiếm ban đầu, dựa trên độ phù hợp ngữ nghĩa (semantic relevance) với truy vấn (query) hiện tại.

**Quy trình Re-ranking**:

```mermaid
flowchart LR
    S1["1. Retrieval: Vector DB / BM25 -> Top-N tài liệu"] --> S2["2. Re-ranking: Chấm điểm từng cặp (Query, Doc)"]
    S2 --> S3["3. Top-K: Chọn K tài liệu tốt nhất -> LLM"]
```
**Các loại Re-ranker phổ biến**:

| Re-ranker        |                          Mô tả ngắn                        |        Ví dụ mô hình      |
|------------------|:----------------------------------------------------------:|:-------------------------:|
|   Cross-Encoder  |   Nhập query + document vào 1 mô hình → tính điểm          |   BERT, MiniLM, E5        |
|   Bi-Encoder     |   Mã hóa riêng query & document → dot product → tính điểm  |   Sentence-BERT, ColBERT  |
|   LM Re-ranker   |   Dùng chính LLM để cho điểm (dùng prompt + documents)     |   GPT-4, Claude, Gemini   |


**So sánh Retrieval vs Re-ranking**:

|      Tiêu chí     |                Retrieval              |                  Re-ranking                |
|:-----------------:|:-------------------------------------:|:------------------------------------------:|
|   Mục tiêu chính  |   Truy xuất nhanh, sơ bộ              |   Tăng chất lượng kết quả                  |
|   Tốc độ          |   Rất nhanh (faiss, vector db)        |   Chậm hơn (vì cần dùng mô hình nặng hơn)  |
|   Độ chính xác    |   Trung bình (embedding có thể lệch)  |   Cao hơn nhờ mô hình ngữ nghĩa sâu        |
|   Kiến thức       |   Không cần fine-tune                 |   Có thể fine-tune theo domain             |

**Ví dụ thực tế: RAG với Re-ranking**:

```mermaid
flowchart LR
    Q["Query: Side effects of Ibuprofen?"] --> S1["Step 1: Retrieval (10 đoạn từ Wikipedia, PubMed)"]
    S1 --> S2["Step 2: Cross-Encoder Re-rank (#3, #7, #1 cao nhất)"]
    S2 --> S3["Step 3: LLM tổng hợp câu trả lời chính xác"]
```
**Khi nào nên dùng Re-ranking?**

|                     Trường hợp                    |   Gợi ý dùng re-ranking  |
|:-------------------------------------------------:|:------------------------:|
| ❌ Kết quả truy xuất không đủ chính xác            | ✅ Có                     |
|   ✅ Yêu cầu câu trả lời có độ tin cậy cao         |   ✅ Có                   |
|   ⏱️ Hệ thống yêu cầu tốc độ cao, nhiều request/s  |   ❌ Không bắt buộc       |
|   🧾 Cần kiểm soát độ phù hợp chặt chẽ theo query  |   ✅ Có                   |


**Sơ đồ Re-ranking Pipeline trong RAG**:

```mermaid
flowchart TD
    Q["1. User Query: What are the side effects of Ibuprofen?"] --> R["2. Retriever (Vector DB / Search Engine)"]
    R -->|"Top-N theo embedding"| D1["Doc1: Ibuprofen may cause nausea..."]
    R --> D2["Doc2: Paracetamol is safer for stomach..."]
    R --> D3["Doc3: Common side effects of Ibuprofen..."]
    D1 --> RR["3. Re-ranker (Cross-Encoder / LLM)"]
    D2 --> RR
    D3 --> RR
    RR -->|"Doc3: 0.92 · Doc1: 0.83 (Loại Doc2: 0.41)"| TK["4. Top-K Documents (Doc3, Doc1)"]
    TK --> LLM["5. LLM Generate"]
    LLM --> ANS["Final Answer: Nausea, dizziness, stomach irritation..."]
```
|   Bước  |                  Thao tác thực hiện                 |              Mô hình có thể dùng            |
|:-------:|:---------------------------------------------------:|:-------------------------------------------:|
|   1️⃣     |   Nhận query người dùng                             |   —                                         |
|   2️⃣     |   Truy xuất tài liệu tương tự                       |   FAISS, Pinecone, Weaviate, Elasticsearch  |
|   3️⃣     |   Re-rank top-N document theo độ phù hợp ngữ nghĩa  |   BGE-reranker, cross-encoder, GPT          |
|   4️⃣     |   Lọc ra K documents có điểm cao nhất               |   Top-K từ bước re-rank                     |
|   5️⃣     |   LLM đọc & tổng hợp câu trả lời                    |   OpenAI GPT-4, Claude, Mistral, LLaMA…     |

**Ghi chú**:
- Re-ranking đặc biệt quan trọng nếu tài liệu gốc dài, nhiều nhiễu, hoặc yêu cầu chính xác cao (y khoa, pháp lý).
- LLM (như GPT) cũng có thể làm luôn vai trò Re-ranker nếu được prompt đúng.
- Có thể kết hợp multi-stage retrieval: đầu tiên là dense retrieval (vector), sau đó re-rank bằng cross-encoder hoặc LLM để tăng độ chính xác.


## 4. Chunking Techniques (chia nhỏ tài liệu cho RAG)

> **Chunking** là quá trình chia nhỏ tài liệu văn bản thành những đoạn (“chunk”) hợp lý để phục vụ cho tìm kiếm, embedding, hoặc sinh văn bản.

Các chunk phải **đủ nhỏ để nhúng** (embedding) hoặc **load vào context window**, nhưng vẫn phải **giữ được ngữ nghĩa** để có thể phục vụ tốt việc truy vấn.

📚 **1. Fixed Size Chunking**

Mô tả: Chia tài liệu thành các đoạn cố định theo số lượng token, ký tự, hoặc câu.
•	Ví dụ: Cứ mỗi 512 tokens là 1 chunk.
•	Không quan tâm đến ranh giới ngữ nghĩa.

🔧 Dễ triển khai
⚠️ Có thể cắt ngang ý nghĩa câu/paragrap

Use Case: Dữ liệu đồng đều, không yêu cầu cao về ngữ nghĩa (e.g. logs, plain text content)

---

🧠 **2. Semantic Chunking**

Mô tả: Chia văn bản theo ngữ nghĩa tự nhiên – ví dụ chia theo đoạn văn, câu đầy đủ, hoặc các phần logic.
•	Dựa trên điểm dừng hợp lý (ví dụ: chấm hết, headers).
•	Có thể dùng mô hình phân tích ngữ nghĩa hoặc tóm tắt để xác định.

✅ Preserve ngữ nghĩa tốt
⚠️ Chi phí xử lý cao hơn

Use Case: Tài liệu kỹ thuật, sách, báo – nơi ngữ cảnh của đoạn rất quan trọng.

---

🔁 **3. Recursive Chunking (RAG phổ biến dùng cách này)**

Mô tả: Là kỹ thuật lai giữa semantic chunking và fixed chunking.
•	Nếu đoạn vượt quá size cho phép → chia nhỏ hơn nữa theo hierarchy:
•	Từ section → paragraph → sentence → token
•	Đảm bảo không mất ngữ nghĩa mà vẫn nằm trong size cho phép.

✅ Cân bằng ngữ nghĩa và size limit
🔁 Xử lý đệ quy rất linh hoạt

Use Case: Khi cần tối ưu chunk cho embedding/vector search nhưng vẫn đảm bảo meaning.

---

🤖 **4. Agentic Chunking**

Mô tả: Chunking do một LLM agent tự động quyết định – không cố định theo token hay cấu trúc.
•	Agent được cấp mục tiêu (ví dụ: tách đoạn liên quan đến “Security Policy”) và tự chia văn bản theo cách tối ưu.
•	Có thể kết hợp với Retrieval hoặc Routing.

🧠 Thông minh, thích nghi theo mục tiêu
⚙️ Chi phí cao, cần orchestrator hoặc agent framework

Use Case: Complex pipelines, multi-modal inputs, systems with routing.

---

📄 **5. Document Chunking**

Mô tả: Mỗi tài liệu được coi là một chunk độc lập, không chia nhỏ.
•	Dùng trong các hệ thống mà tài liệu ngắn (form, ticket), hoặc khi không muốn cắt nội dung.

✅ Bảo toàn toàn bộ ngữ cảnh
⚠️ Không phù hợp với tài liệu dài

Use Case: Email, blog ngắn, notes, Q&A form…


### So sánh tổng quan

| Kỹ thuật              | Mô tả                                                                 |
|-----------------------|----------------------------------------------------------------------|
| Fixed-size Chunking   | Cắt đều theo số token                                                |
| Semantic Chunking     | Cắt theo đoạn văn, chủ đề, context                                   |
| Recursive Chunking    | Dùng kỹ thuật top-down / bottom-up để tìm điểm chia logic            |
| Agentic Chunking      | Dùng Agent để đọc, hiểu, tự quyết định chunk                         |
| Document Chunking     | Cắt theo cấu trúc có sẵn như mục lục, heading, markdown section      |

---

## 5. Khi nào sử dụng RAG?

- Dữ liệu không nằm trong pretraining của LLM.
- Dữ liệu cần cập nhật thường xuyên (realtime, dynamic).
- Cần độ chính xác cao và có nguồn tham khảo.
- Giảm hallucination từ LLM.

---

## 6. RAG vs MCP

- **RAG**: lấy dữ liệu từ nguồn đã được indexing sẵn (offline).
- **MCP**: truy cập dữ liệu động theo thời gian thực (real-time execution).
- Nhiều hệ thống dùng kết hợp cả RAG + MCP để tận dụng điểm mạnh của mỗi mô hình.

---
**References**:
1. [Advanced RAG Techniques](https://medium.com/@yugank.aman/advanced-rag-techniques-0c283aacf5ba)