import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { auth } from "../firebase";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:5000";

const DEMO_PROFILES = [
  /* AI & Machine Learning */
  { domain: "AI & Machine Learning", label: "Generative AI Engineer", icon: "🧠", jd: "Seeking a Generative AI Engineer proficient in LLMs (GPT-4, Llama 3), LangChain, Vector Databases (Pinecone/Milvus), RAG architectures, and fine-tuning techniques. Experience with Python, PyTorch, and deploying AI agents required." },
  { domain: "AI & Machine Learning", label: "Machine Learning Engineer", icon: "🤖", jd: "ML Engineer needed with expertise in Python, TensorFlow, PyTorch, scikit-learn, NLP, computer vision, MLOps, Docker, Kubernetes, feature engineering, A/B testing, and model deployment at scale." },
  { domain: "AI & Machine Learning", label: "AI Research Scientist", icon: "🧬", jd: "AI Research Scientist required with expertise in deep learning, transformers, reinforcement learning, GANs, PyTorch, TensorFlow, research paper writing, mathematical optimization, and NLP/CV." },
  { domain: "AI & Machine Learning", label: "Computer Vision Engineer", icon: "👁️", jd: "Computer Vision Engineer needed with skills in OpenCV, PyTorch, image segmentation, object detection (YOLO), and deep learning. Experience deploying models to edge devices (Jetson/Coral) is a plus." },
  { domain: "AI & Machine Learning", label: "Prompt Engineer", icon: "✍️", jd: "Prompt Engineer required for LLM optimization, chain-of-thought prompting, and building AI guardrails. Experience with multimodal models, prompt versioning, and improving AI response accuracy." },
  { domain: "AI & Machine Learning", label: "Voice AI Engineer", icon: "🗣️", jd: "Expertise in ASR (Automatic Speech Recognition), TTS (Text-to-Speech), Whisper, and speech-to-text processing. Experience building conversational voice agents and optimizing latency." },

  /* Software Engineering */
  { domain: "Software Engineering", label: "Frontend Developer", icon: "🎨", jd: "Seeking a Frontend Developer skilled in React, TypeScript, Next.js, Tailwind CSS, Webpack, Jest, Cypress, and responsive design. Experience with state management (Redux/Zustand), REST/GraphQL APIs, and performance optimization required." },
  { domain: "Software Engineering", label: "Backend Developer", icon: "⚙️", jd: "Looking for a Backend Developer with expertise in Node.js, Express, Python, Django, PostgreSQL, MongoDB, Redis, Docker, REST APIs, GraphQL, and microservices architecture. Knowledge of authentication, caching, and CI/CD pipelines." },
  { domain: "Software Engineering", label: "Full Stack Developer", icon: "💻", jd: "Full Stack Developer needed with skills in React, Node.js, TypeScript, PostgreSQL, MongoDB, Docker, AWS, REST APIs, GraphQL, Git, CI/CD, and agile methodologies. Experience building scalable web applications end-to-end." },
  { domain: "Software Engineering", label: "Java Developer", icon: "☕", jd: "Java Developer needed with skills in Java 17+, Spring Boot, Hibernate, JPA, Maven/Gradle, JUnit, Microservices, Kafka, Docker, REST APIs, and enterprise application development." },
  { domain: "Software Engineering", label: "Python Developer", icon: "🐍", jd: "Python Developer required with expertise in Python 3, Django/Flask/FastAPI, SQLAlchemy, Celery, Redis, PostgreSQL, Docker, pytest, REST APIs, and async programming." },
  { domain: "Software Engineering", label: "Go Developer", icon: "🔹", jd: "Go Developer needed with skills in Go, gRPC, Protocol Buffers, Docker, Kubernetes, microservices, concurrency patterns, PostgreSQL, Redis, and distributed systems." },
  { domain: "Software Engineering", label: "Rust Developer", icon: "🦀", jd: "Rust Developer required with expertise in Rust, cargo, async/await, WebAssembly, systems programming, memory safety, concurrency, Tokio, Actix-web, and performance optimization." },
  { domain: "Software Engineering", label: "Vue.js Developer", icon: "🟢", jd: "Vue.js Developer needed with expertise in Vue 3, Composition API, Pinia/Vuex, Vite, TypeScript, and Nuxt.js. Experience with component libraries like Vuetify or Element Plus and REST/GraphQL integration." },
  { domain: "Software Engineering", label: "Svelte Developer", icon: "🟧", jd: "Expertise in SvelteKit, stores, reactive programming, Vite, and TypeScript. Experience building high-performance, lightweight web applications with seamless animations and server-side rendering." },

  /* Mobile & App Development */
  { domain: "Mobile & App Development", label: "iOS Developer", icon: "📱", jd: "iOS Developer required with expertise in Swift, SwiftUI, UIKit, Core Data, Combine, XCTest, CocoaPods/SPM, REST APIs, Push Notifications, App Store deployment, and MVVM architecture." },
  { domain: "Mobile & App Development", label: "Android Developer", icon: "🤖", jd: "Android Developer needed with skills in Kotlin, Jetpack Compose, Android SDK, Room, Retrofit, Coroutines, Dagger/Hilt, MVVM, Material Design, Firebase, and Google Play deployment." },
  { domain: "Mobile & App Development", label: "React Native Developer", icon: "📲", jd: "React Native Developer required with expertise in React Native, TypeScript, Redux, Navigation, Expo, native modules, REST APIs, Firebase, push notifications, and cross-platform mobile development." },
  { domain: "Mobile & App Development", label: "Flutter Developer", icon: "🐦", jd: "Flutter Developer needed with expertise in Dart, Bloc/Provider state management, platform channels, unit/widget testing, and publishing to iOS/Android. Experience with Firebase and local storage (Hive/Isar) is preferred." },
  { domain: "Mobile & App Development", label: "AR/VR Developer", icon: "🕶️", jd: "AR/VR Developer needed with expertise in Unity, C#, OpenXR, ARKit, and Spatial Computing. Experience building immersive experiences for Meta Quest, Vision Pro, or HoloLens, including 3D asset optimization." },
  { domain: "Mobile & App Development", label: "Mobile Tech Lead", icon: "📱", jd: "Mobile Tech Lead needed with expertise in mobile architecture (MVVM/TCA), mentoring, CI/CD for mobile, and app performance. Deep knowledge of iOS (Swift) and/or Android (Kotlin) ecosystem required." },

  /* Cloud, DevOps & SRE */
  { domain: "Cloud, DevOps & SRE", label: "DevOps Engineer", icon: "🚀", jd: "DevOps Engineer required with expertise in Docker, Kubernetes, Terraform, Ansible, Jenkins, GitHub Actions, AWS/GCP/Azure, Linux, Nginx, monitoring (Prometheus/Grafana), and infrastructure as code." },
  { domain: "Cloud, DevOps & SRE", label: "Cloud Architect", icon: "☁️", jd: "Cloud Architect needed with expertise in AWS (EC2, S3, Lambda, RDS), GCP, Azure, Terraform, Kubernetes, microservices, serverless architecture, networking (VPC, DNS), and cloud security best practices." },
  { domain: "Cloud, DevOps & SRE", label: "Site Reliability Engineer", icon: "🛡️", jd: "SRE needed with expertise in Linux, Docker, Kubernetes, Terraform, Prometheus, Grafana, PagerDuty, incident management, chaos engineering, distributed systems, and SLA/SLO management." },
  { domain: "Cloud, DevOps & SRE", label: "Platform Engineer", icon: "🏗️", jd: "Platform Engineer needed with expertise in Kubernetes, Helm, ArgoCD, Terraform, service mesh (Istio), observability (OpenTelemetry), CI/CD pipelines, and internal developer platform tooling." },
  { domain: "Cloud, DevOps & SRE", label: "FinOps Cloud Analyst", icon: "💰", jd: "FinOps Analyst required with expertise in AWS Cost Explorer, Azure Cost Management, CloudHealth, and cost optimization strategies. Experience with tagging policies, reserved instances, and cloud financial governance." },
  { domain: "Cloud, DevOps & SRE", label: "SRE Tech Lead", icon: "🛰️", jd: "Experience with Kubernetes, Terraform, Go, Prometheus, and multi-region cloud architecture. Proven track record of improving 99.99% availability and managing complex incident response." },
  
  /* Data & Analytics */
  { domain: "Data & Analytics", label: "Data Engineer", icon: "🔧", jd: "We are looking for a Data Engineer with expertise in Apache Spark, Kafka, Airflow, dbt, Docker, Kubernetes, and cloud platforms (AWS/GCP). Experience with distributed systems, ETL pipelines, and data warehousing is essential." },
  { domain: "Data & Analytics", label: "Data Scientist", icon: "📊", jd: "Data Scientist required with skills in Python, R, SQL, Pandas, NumPy, scikit-learn, TensorFlow, statistical modeling, A/B testing, data visualization (Matplotlib/Tableau), and business analytics." },
  { domain: "Data & Analytics", label: "Data Analyst", icon: "📈", jd: "Data Analyst required with expertise in SQL, Python, Excel, Tableau, Power BI, statistical analysis, data cleaning, ETL processes, business intelligence, and dashboard creation." },
  { domain: "Data & Analytics", label: "Business Intelligence Lead", icon: "📊", jd: "BI Lead required with expertise in data visualization, ETL, Looker, SQL, and business strategy. Experience transforming complex datasets into actionable executive insights and dashboards." },
  { domain: "Data & Analytics", label: "Big Data Architect", icon: "🐘", jd: "Big Data Architect required with expertise in Hadoop, Hive, Presto, Snowflake, and data lake design. Experience with data governance, metadata management, and architecting petabyte-scale data platforms." },
  { domain: "Data & Analytics", label: "Database Administrator", icon: "🗄️", jd: "DBA required with expertise in PostgreSQL, MySQL, MongoDB, Redis, Oracle, query optimization, indexing, backup/recovery, replication, database security, and performance tuning." },
  { domain: "Data & Analytics", label: "ETL Developer", icon: "🔄", jd: "ETL Developer needed with expertise in Informatica, Talend, SSIS, SQL, Python, data warehousing, star/snowflake schemas, data quality, Apache NiFi, and big data technologies." },

  /* Cybersecurity & Compliance */
  { domain: "Cybersecurity & Compliance", label: "Cybersecurity Analyst", icon: "🔒", jd: "Cybersecurity Analyst needed with skills in penetration testing, SIEM tools, Wireshark, Metasploit, Burp Suite, network security, incident response, OWASP Top 10, SOC operations, and compliance frameworks (ISO 27001, NIST)." },
  { domain: "Cybersecurity & Compliance", label: "Security Engineer", icon: "🛡️", jd: "Security Engineer required with skills in cloud security (AWS/GCP), IAM, encryption, vulnerability scanning, SAST/DAST, container security, zero trust architecture, and compliance automation." },
  { domain: "Cybersecurity & Compliance", label: "Security Architect", icon: "🏰", jd: "Security Architect needed with expertise in Zero-trust, IAM, threat modeling, and regulatory compliance (SOC2/ISO). Experience designing secure infrastructure for cloud-native applications." },
  { domain: "Cybersecurity & Compliance", label: "Cloud Security Engineer", icon: "🛡️", jd: "Cloud Security Engineer required with expertise in CloudTrail, GuardDuty, IAM least privilege, and VPC security. Experience implementing WAF and automated security response in cloud environments." },
  { domain: "Cybersecurity & Compliance", label: "Data Privacy Officer", icon: "📋", jd: "DPO required with expertise in GDPR, CCPA, data auditing, and privacy-by-design frameworks. Experience handling data subject requests, impact assessments, and coordinating with legal compliance teams." },
  { domain: "Cybersecurity & Compliance", label: "Compliance Auditor", icon: "📝", jd: "Compliance Auditor required with expertise in Soc2, ISO 27001, internal controls, and risk reporting. Experience using GRC tools to manage enterprise compliance and audit cycles." },

  /* Web3 & Blockchain */
  { domain: "Web3 & Blockchain", label: "Blockchain Developer", icon: "⛓️", jd: "Blockchain Developer required with expertise in Solidity, Ethereum, Web3.js, Hardhat, smart contracts, DeFi protocols, NFTs, IPFS, Rust, cryptography, and decentralized application architecture." },
  { domain: "Web3 & Blockchain", label: "Smart Contract Auditor", icon: "⚔️", jd: "Blockchain Security Auditor required with deep knowledge of Solidity, smart contract vulnerabilities (Reentrancy, Front-running), Slither, Mythril, and Echidna. Experience auditing DeFi protocols and L2 scaling solutions." },
  { domain: "Web3 & Blockchain", label: "Web3 Architect", icon: "🌐", jd: "Web3 Architect needed with expertise in IPFS, OrbitDB, tokenomics, and cross-chain interoperability. Experience designing decentralized governance (DAO) and P2P networking protocols." },

  /* Fintech & Trading */
  { domain: "Fintech & Trading", label: "Quantitative Researcher", icon: "📉", jd: "Quantitative Researcher for Fintech needed with expertise in Python/C++, stochastic calculus, algorithmic trading, risk modeling, and backtesting. Strong background in mathematics, statistics, and financial engineering." },
  { domain: "Fintech & Trading", label: "Fintech Compliance Officer", icon: "🏦", jd: "Compliance Officer required with skills in AML/KYC, financial regulations, and risk assessment. Experience coordinating with regulatory bodies and managing internal financial audits." },

  /* Specialized Engineering */
  { domain: "Specialized Engineering", label: "Embedded Systems Engineer", icon: "🔌", jd: "Embedded Systems Engineer required with expertise in C, C++, RTOS, ARM Cortex, I2C/SPI/UART, PCB design, firmware development, IoT protocols (MQTT/CoAP), and hardware-software integration." },
  { domain: "Specialized Engineering", label: "Robotics Engineer", icon: "🦾", jd: "Robotics Software Engineer needed with skills in ROS/ROS2, C++, Python, SLAM, motion planning, and computer vision. Experience with LIDAR, IFU sensor fusion, and Gazebo simulation preferred." },
  { domain: "Specialized Engineering", label: "Embedded Linux Engineer", icon: "🐧", jd: "Embedded Linux Engineer required with skills in Yocto Project, Buildroot, kernel development, device drivers, C/C++, and hardware abstraction layers. Experience with ARM architectures and bootloaders (U-Boot) is essential." },
  { domain: "Specialized Engineering", label: "Robotics Scientist", icon: "🤖", jd: "Research and development in autonomous systems, pathfinding algorithms, and perception. Proficiency in C++, ROS, and advanced mathematics for kinematics and dynamics." },
  { domain: "Specialized Engineering", label: "FPGA Engineer", icon: "📟", jd: "Expertise in Verilog/VHDL, Xilinx Vivado, high-speed transceivers, and DSP implementation. Experience in low-latency signal processing for telecommunications or high-frequency trading." },
  { domain: "Specialized Engineering", label: "Hardware Design Engineer", icon: "📐", jd: "Hardware Engineer needed for PCB layout (Altium/KiCad), digital logic, and signal integrity. Experience with FPGA programming (Verilog/VHDL) and prototyping hardware-software systems." },

  /* Product, Design & Writing */
  { domain: "Product, Design & Writing", label: "Product Manager", icon: "📋", jd: "Product Manager required with skills in product strategy, user research, A/B testing, Jira, agile/scrum, roadmap planning, data-driven decision making, stakeholder management, and competitive analysis." },
  { domain: "Product, Design & Writing", label: "UI/UX Designer", icon: "🎯", jd: "UI/UX Designer required with expertise in Figma, Adobe XD, Sketch, user research, wireframing, prototyping, design systems, accessibility (WCAG), responsive design, user testing, and interaction design." },
  { domain: "Product, Design & Writing", label: "Product Designer", icon: "🎨", jd: "Product Designer needed with expertise in user-centered design, Figma, usability testing, and prototyping. Experience building and maintaining complex design systems for web and mobile products." },
  { domain: "Product, Design & Writing", label: "Technical Writer", icon: "📝", jd: "Technical Writer needed with expertise in API documentation, Markdown, Git, DITA/XML, content management systems, developer documentation, style guides, and technical communication for software products." },
  
  /* Business & Management */
  { domain: "Business & Management", label: "Growth Marketer", icon: "🚀", jd: "Growth Marketer required with skills in A/B testing, SQL, Google Analytics, SEO/SEM, email automation, and conversion rate optimization (CRO). Experience with Mixpanel, Segment, and data-driven marketing strategies." },
  { domain: "Business & Management", label: "Technical Program Manager", icon: "📅", jd: "TPM needed for cross-functional delivery, risk mitigation, and agile scaling within high-growth tech teams. Expertise in SDLC, project tracking tools (Jira/Asana), and dependency management." },
  { domain: "Business & Management", label: "Engineering Manager", icon: "👥", jd: "Experience in team leadership, roadmap planning, technical architecture, and recruitment. Proven ability to scale engineering teams while maintaining high code quality and employee engagement." },
  { domain: "Business & Management", label: "Operations Manager", icon: "⚙️", jd: "Operations Manager needed with skills in workflow optimization, resource planning, and internal tooling. Experience managing ERP systems and scaling internal operational capacity." },
  { domain: "Business & Management", label: "Sales Engineer", icon: "🤝", jd: "Technical Sales Engineer required for software demos, RFP responses, and technical stakeholder management. Experience bridging the gap between product engineering and enterprise customer requirements." },
  { domain: "Business & Management", label: "Developer Advocate", icon: "🥑", jd: "Developer Advocate required to build community, write technical content, and create SDK examples. Experience speaking at conferences and acting as a bridge between developers and product teams." },

  /* Industry Verticals */
  { domain: "Industry Verticals", label: "Healthcare IT Specialist", icon: "🏥", jd: "Healthcare IT Specialist needed with expertise in HL7, DICOM, EHR integration, and HIPAA compliance. Experience optimizing clinical workflows and ensuring data interoperability in hospital settings." },
  { domain: "Industry Verticals", label: "Biotech Researcher", icon: "🧪", jd: "Biotech Researcher required with expertise in bioinformatics, R/Python, and sequencing data. Experience using drug discovery tools and analyzing large-scale biological datasets for research." },
  { domain: "Industry Verticals", label: "EdTech Product Manager", icon: "🎓", jd: "Product Manager needed for LMS systems, student engagement metrics, and educational UX. Knowledge of pedagogy and building accessible, engaging learning platforms for global students." },
  { domain: "Industry Verticals", label: "Manufacturing Systems Eng", icon: "🏭", jd: "Manufacturing Engineer needed with skills in PLC programming, MES, SCADA, and industrial IoT. Experience automating factory floors and optimizing production lines using data-driven insights." },
  { domain: "Industry Verticals", label: "SAP Consultant", icon: "🏢", jd: "SAP Consultant required with expertise in SAP S/4HANA, ABAP, SAP Fiori, SAP BW/4HANA, SD/MM/FI modules, data migration, integration, and business process optimization." },
  { domain: "Industry Verticals", label: "Salesforce Developer", icon: "💼", jd: "Salesforce Developer needed with skills in Apex, Visualforce, Lightning Web Components, SOQL, Salesforce DX, integration patterns, Flow Builder, and Salesforce administration." },
];

export default function UploadPanel({ onResult, onLoading }) {
  const [file, setFile] = useState(null);
  const [jdText, setJdText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const fileRef = useRef();

  const handleFile = (f) => {
    if (f && (f.name.endsWith(".pdf") || f.name.endsWith(".docx"))) {
      setFile(f);
    }
  };

  const selectProfile = (profile) => {
    setJdText(profile.jd);
    setDropdownOpen(false);
  };

  const handleSubmit = async () => {
    if (!file || !jdText.trim()) return;
    onLoading(true);
    setIsAnalysing(true);
    console.info("Starting Analysis: Posting to backend...");
    try {
      const token = await auth.currentUser.getIdToken();
      const form = new FormData();
      form.append("resume_file", file);
      form.append("jd_text", jdText);
      const { data } = await axios.post(`${BACKEND}/analyze`, form, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 90000 // 90s timeout safety buffer for local NLP
      });
      console.info("Analysis Complete:", data);
      onResult(data);
    } catch (err) {
      console.error("ANALYSIS ERROR:", err);
      alert("Analysis failed. Details: " + (err.response?.data?.error || err.message));
    } finally {
      onLoading(false);
      setIsAnalysing(false);
    }
  };

  return (
    <>
      <style>{`
        .upload-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          overflow: visible;
        }
        @media (max-width: 700px) {
          .upload-grid { grid-template-columns: 1fr; }
        }

        .upload-zone {
          min-height: 160px;
          border: 1.5px dashed var(--border-color);
          border-radius: 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 24px 16px;
          cursor: pointer;
          transition: all 0.25s ease;
          background: var(--hover-bg);
        }
        .upload-zone:hover, .upload-zone.drag-over {
          border-color: var(--accent-color);
          background: var(--accent-glow);
          box-shadow: 0 0 30px var(--accent-glow);
        }
        .upload-zone.has-file {
          border-color: var(--accent-color);
          background: var(--accent-glow);
        }

        .upload-label {
          color: var(--text-secondary);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 10px;
        }

        .upload-textarea {
          width: 100%;
          height: 180px;
          padding: 16px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 14px;
          color: var(--text-primary);
          font-size: 13px;
          line-height: 1.6;
          resize: none;
          outline: none;
          font-family: 'Sora', sans-serif;
          box-sizing: border-box;
          transition: border-color 0.2s;
        }
        .upload-textarea:focus { border-color: var(--accent-color); }
        .upload-textarea::placeholder { color: var(--text-muted); }

        .demo-dropdown-wrap {
          position: relative;
        }
        .demo-dropdown-btn {
          background: var(--accent-glow);
          border: 1px solid var(--border-color);
          color: var(--accent-color);
          font-size: 11px;
          font-weight: 600;
          padding: 5px 14px;
          border-radius: 8px;
          cursor: pointer;
          font-family: 'Sora', sans-serif;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .demo-dropdown-btn:hover {
          background: rgba(59,130,246,0.2);
          border-color: rgba(59,130,246,0.4);
        }
        .demo-dropdown-btn .arrow {
          transition: transform 0.2s;
          font-size: 10px;
        }
        .demo-dropdown-btn .arrow.open {
          transform: rotate(180deg);
        }

        .demo-dropdown-menu {
          position: absolute;
          top: 100%;
          right: 0;
          margin-top: 6px;
          width: 320px;
          max-height: 420px;
          overflow-y: auto;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          box-shadow: 0 12px 40px rgba(0,0,0,0.6);
          z-index: 9999;
          padding: 6px;
        }
        .demo-dropdown-menu::-webkit-scrollbar { width: 4px; }
        .demo-dropdown-menu::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 99px; }

        .demo-dropdown-domain {
          font-size: 10px;
          font-weight: 800;
          color: var(--accent-color);
          text-transform: uppercase;
          letter-spacing: 0.1em;
          padding: 12px 12px 6px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .demo-dropdown-domain:not(:first-of-type) {
           border-top: 1px solid var(--border-color);
           margin-top: 6px;
        }

        .demo-dropdown-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 7px 12px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.15s;
          border: none;
          width: 100%;
          background: transparent;
          text-align: left;
          font-family: 'Sora', sans-serif;
        }
        .demo-dropdown-item:hover {
          background: rgba(59,130,246,0.12);
        }
        .demo-dropdown-item-icon {
          font-size: 16px;
          flex-shrink: 0;
        }
        .demo-dropdown-item-label {
          color: var(--text-primary);
          font-size: 12px;
          font-weight: 500;
        }

        .demo-dropdown-search {
          width: 100%;
          padding: 8px 12px;
          background: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          color: var(--text-primary);
          font-size: 12px;
          font-family: 'Sora', sans-serif;
          outline: none;
          margin-bottom: 6px;
          box-sizing: border-box;
        }
        .demo-dropdown-search::placeholder { color: var(--text-muted); }
        .demo-dropdown-search:focus { border-color: var(--accent-color); }

        .upload-submit {
          grid-column: 1 / -1;
          display: flex;
          justify-content: center;
        }
        .upload-submit-btn {
          background: linear-gradient(135deg, #3b82f6, #6366f1);
          border: none;
          color: #fff;
          padding: 14px 48px;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          font-family: 'Sora', sans-serif;
          transition: all 0.3s;
          box-shadow: 0 4px 20px rgba(59,130,246,0.35);
        }
        .upload-submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 32px rgba(59,130,246,0.5);
        }
        .upload-submit-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          box-shadow: none;
        }
      `}</style>

      <div className="upload-grid">
        {/* Resume */}
        <div>
          <div className="upload-label">Resume (PDF or DOCX)</div>
          <div
            className={`upload-zone ${dragging ? "drag-over" : ""} ${file ? "has-file" : ""}`}
            onClick={() => fileRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
          >
            <div style={{ fontSize: 32 }}>{file ? "📄" : "⬆️"}</div>
            {file ? (
              <>
                <p style={{ color: "var(--accent-color)", fontWeight: 600, margin: 0, fontSize: 14 }}>{file.name}</p>
                <p style={{ color: "var(--text-muted)", fontSize: 11, margin: 0 }}>Click to change</p>
              </>
            ) : (
              <>
                <p style={{ color: "var(--text-secondary)", margin: 0, fontSize: 13 }}>Drop your resume here</p>
                <p style={{ color: "var(--text-muted)", fontSize: 11, margin: 0 }}>PDF or DOCX</p>
              </>
            )}
          </div>
          <input ref={fileRef} type="file" accept=".pdf,.docx"
            style={{ display: "none" }} onChange={(e) => handleFile(e.target.files[0])} />
        </div>

        {/* JD */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div className="upload-label" style={{ marginBottom: 0 }}>Job Description</div>
            <DemoDropdown
              profiles={DEMO_PROFILES}
              isOpen={dropdownOpen}
              onToggle={() => setDropdownOpen(!dropdownOpen)}
              onSelect={selectProfile}
              onClose={() => setDropdownOpen(false)}
            />
          </div>
          <textarea
            className="upload-textarea"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste the job description here, or pick a sample role above..."
          />
        </div>

        {/* Submit */}
        <div className="upload-submit" style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <button
            className="dash-btn-outline"
            onClick={() => { setFile(null); setJdText(""); }}
            style={{ padding: "14px 24px", borderRadius: "10px" }}
          >
            🗑️ Clear
          </button>
          <button
            className={`upload-submit-btn ${file && jdText.trim() ? "pulse-btn" : ""}`}
            onClick={handleSubmit}
            disabled={!file || !jdText.trim() || isAnalysing}
          >
            {isAnalysing ? "⌛ Analyzing..." : "✦ Analyze My Profile"}
          </button>
        </div>
      </div>
    </>
  );
}

function DemoDropdown({ profiles, isOpen, onToggle, onSelect, onClose }) {
  const [search, setSearch] = useState("");
  const wrapRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      const handleOutside = (e) => {
        if (wrapRef.current && !wrapRef.current.contains(e.target)) {
          onClose();
        }
      };
      document.addEventListener("mousedown", handleOutside);
      return () => document.removeEventListener("mousedown", handleOutside);
    }
  }, [isOpen, onClose]);

  const filtered = profiles.filter(p =>
    p.label.toLowerCase().includes(search.toLowerCase()) ||
    p.domain.toLowerCase().includes(search.toLowerCase())
  );

  // Group by domain
  const grouped = filtered.reduce((acc, p) => {
    if (!acc[p.domain]) acc[p.domain] = [];
    acc[p.domain].push(p);
    return acc;
  }, {});

  return (
    <div className="demo-dropdown-wrap" ref={wrapRef}>
      <button 
        className="demo-dropdown-btn" 
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
      >
        🧪 Sample JDs ({profiles.length})
        <span className={`arrow ${isOpen ? "open" : ""}`}>▾</span>
      </button>

      {isOpen && (
        <div 
          className="demo-dropdown-menu"
        >
          <input
            className="demo-dropdown-search"
            placeholder="Search roles or domains..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
          
          <div style={{ paddingBottom: 8 }}>
            {Object.keys(grouped).map((domain) => (
              <div key={domain}>
                <div className="demo-dropdown-domain">
                  <span>{domain}</span>
                </div>
                {grouped[domain].map((p, i) => (
                  <button
                    key={i}
                    className="demo-dropdown-item"
                    onClick={(e) => { e.stopPropagation(); onSelect(p); setSearch(""); }}
                  >
                    <span className="demo-dropdown-item-icon">{p.icon}</span>
                    <span className="demo-dropdown-item-label">{p.label}</span>
                  </button>
                ))}
              </div>
            ))}
            
            {Object.keys(grouped).length === 0 && (
              <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 12, textAlign: "center", padding: 24 }}>
                No matching roles found
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
