## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React SPA 应用"]
        A1["页面路由"]
        A2["状态管理 - Zustand"]
        A3["UI组件库"]
    end
    subgraph "数据层"
        B["Mock数据服务"]
        B1["线索数据集"]
        B2["判重结果集"]
        B3["渠道配置集"]
    end
    subgraph "工具层"
        C["文件解析 - PapaParse"]
        D["导出生成 - XLSX"]
        E["脱敏处理"]
        F["判重引擎"]
    end
    A --> A1
    A --> A2
    A --> A3
    A1 --> B
    A2 --> B
    F --> B1
    F --> B2
    C --> B1
    E --> B1
```

## 2. 技术说明

- **前端框架**：React@18 + TypeScript + Vite
- **初始化工具**：Vite (react-ts 模板)
- **样式方案**：Tailwind CSS@3 + CSS Variables
- **状态管理**：Zustand
- **路由**：React Router@6
- **图表**：Recharts
- **文件解析**：PapaParse (CSV) + XLSX (Excel)
- **后端**：无（纯前端Mock数据模拟）
- **数据库**：无（内存数据 + localStorage持久化）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 工作台首页 - 数据概览仪表盘 |
| /import | 线索导入 - 文件上传与字段映射 |
| /rules | 判重规则 - 规则配置与脱敏设置 |
| /duplicates | 疑似重复池 - 重复组列表与详情 |
| /confirm | 人工确认 - 逐条审核工作台 |
| /attribution | 渠道归因 - 归因看板与预警 |
| /records | 分配记录 - 分配历史与导出 |
| /reports | 每日报表 - 判重日报统计 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    Lead {
        string id PK
        string phone
        string wechat
        string name
        string project
        string city
        string channel
        date importDate
        string sourceFile
        number duplicateScore
        string duplicateLevel
        string status
        string followUpPerson
        string notes
    }
    DuplicateGroup {
        string id PK
        string groupType
        number confidence
        string status
        date createdAt
        string reviewedBy
        string mergeNotes
        string primaryLeadId
    }
    DuplicateGroupLead {
        string groupId FK
        string leadId FK
        boolean isPrimary
    }
    ChannelConfig {
        string id PK
        string channelName
        string channelIcon
        number totalLeads
        number validLeads
        number duplicateRate
    }
    DedupRule {
        string id PK
        string ruleType
        boolean enabled
        number threshold
        string description
    }
    AssignmentRecord {
        string id PK
        string leadId FK
        string assignedTo
        date assignedAt
        string assignedBy
        boolean hasConflict
        string conflictNote
    }
    DailyReport {
        string id PK
        date reportDate
        number totalImported
        number dedupCompleted
        number duplicateCount
        number confirmedCount
        number mergedCount
        number rejectedCount
    }
    DuplicateGroup ||--o{ DuplicateGroupLead : "contains"
    Lead ||--o{ DuplicateGroupLead : "grouped_in"
    Lead ||--o| AssignmentRecord : "assigned"
    ChannelConfig ||--o{ Lead : "source_of"
```

### 5. 判重引擎逻辑

#### 5.1 完全重复检测
- 手机号 + 姓名完全一致
- 评分：100分（最高优先级）

#### 5.2 手机号近似匹配
- 前7位相同 + 同城
- 手机号差1位（编辑距离≤1）
- 评分：80-95分

#### 5.3 跨渠道同人识别
- 不同渠道但手机号/微信号相同
- 手机号相同但姓名不同（可能留错名）
- 评分：70-90分

#### 5.4 老客再咨询
- 手机号/微信号在历史库中匹配
- 结合到院前重复预警
- 评分：60-80分

### 6. 脱敏规则

- 手机号：中间4位替换为 ****（如 138****5678）
- 微信号：仅显示前2位+***（如 wx***）
- 姓名：仅显示姓+*（如 张*）
- 虚拟号段(170/171/162/165/167)自动标记并额外关注
