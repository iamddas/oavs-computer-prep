// Edit this file to change the syllabus. `weight` = relative share inside its subject.
// Cross-check against the official OAVS syllabus annexure when available.
const m = (name, weight, topics) => ({ name, weight, topics: topics.split('|') });

export const SYLLABUS = {
  'Computer Science': [
    m('Computer Fundamentals and Architecture', 10, 'Computer organization|Computer architecture|Functional units|CPU organization|ALU|Control unit|Registers|Instruction cycles|Addressing modes|Instruction sets|Pipelining|Memory organization|Cache memory|Primary and secondary memory|Input/output organization|Interrupts|DMA|Computer arithmetic|Number representation'),
    m('Operating Systems', 11, 'Introduction to operating systems|Types of operating systems|Process management|Threads|CPU scheduling|Process synchronization|Semaphores|Deadlocks|Banker’s algorithm|Memory management|Paging|Segmentation|Virtual memory|Page replacement|File systems|Disk scheduling|Device management|Protection and security|Linux fundamentals'),
    m('Data Structures', 10, 'Arrays|Strings|Linked lists|Stacks|Queues|Circular queues|Trees|Binary trees|Binary search trees|AVL trees|Heaps|Graphs|Hashing|Searching|Sorting|Recursion|Time and space complexity'),
    m('Algorithms', 7, 'Algorithm fundamentals|Asymptotic notation|Big O|Searching algorithms|Sorting algorithms|Divide and conquer|Greedy algorithms|Dynamic programming|Backtracking|Graph traversal|Shortest path|Minimum spanning tree'),
    m('Programming Languages', 16, 'C Programming|C++|Java|Python'),
    m('Database Management Systems', 11, 'Database fundamentals|DBMS architecture|ER diagrams|Relational model|Keys|Relational algebra|SQL|DDL|DML|DCL|TCL|Joins|Subqueries|Views|Indexing|Normalization|Functional dependencies|Transactions|ACID properties|Concurrency control|Database recovery'),
    m('Computer Networks', 11, 'Network fundamentals|Network topologies|LAN, MAN and WAN|OSI model|TCP/IP model|Transmission media|Network devices|IP addressing|IPv4 and IPv6|Subnetting|Routing|Switching|TCP and UDP|HTTP and HTTPS|DNS|DHCP|FTP|SMTP|Network security'),
    m('Digital Electronics', 7, 'Number systems|Binary arithmetic|Complements|Boolean algebra|Logic gates|Universal gates|K-map|SOP and POS|Combinational circuits|Adders|Subtractors|Multiplexers|Demultiplexers|Encoders|Decoders|Flip-flops|Registers|Counters|Sequential circuits|Memory circuits'),
    m('Software Engineering', 5, 'Software development life cycle|Waterfall model|Spiral model|Agile methodology|Requirement analysis|Software design|Software testing|Black-box testing|White-box testing|Software maintenance|Software quality assurance'),
    m('Web Technologies', 5, 'Internet fundamentals|HTML|CSS|JavaScript|DOM|Web browsers|Client-server architecture|HTTP|Web applications|Web security'),
    m('Emerging Technologies', 3, 'Artificial Intelligence|Machine Learning fundamentals|Cloud Computing|Internet of Things|Big Data|Cybersecurity|Blockchain fundamentals|Digital governance'),
    m('Computer Education and Methodology', 8, 'Computer-assisted learning|ICT in education|Teaching methodologies|Lesson planning|Learning objectives|Teaching aids|Computer laboratory management|Educational technology|Assessment and evaluation|Digital learning resources')
  ],
  English: [m('English', 1, 'Grammar|Tenses|Articles|Prepositions|Subject-verb agreement|Active and passive voice|Direct and indirect speech|Synonyms|Antonyms|Idioms and phrases|One-word substitution|Error detection|Sentence improvement|Fill in the blanks|Spelling|Sentence arrangement')],
  Odia: [m('Odia', 1, 'Odia grammar|Vocabulary|Synonyms|Antonyms|Spelling|Idioms|Sentence correction|One-word substitution|Grammar usage|Language comprehension')],
  'Current Affairs': [m('Current Affairs', 1, 'Odisha|National|International|Sports|Awards|Appointments|Government Schemes|Economy|Banking|Science and Technology|Important Days|Reports and Indices|Static GK (fallback)')],
  Reasoning: [
    m('Verbal Reasoning', 7, 'Analogy|Classification|Number series|Alphabet series|Coding-decoding|Blood relations|Direction|Ranking|Syllogism|Statement and conclusion|Seating arrangements|Logical puzzles'),
    m('Non-verbal Reasoning', 3, 'Mirror images|Figure completion|Figure series|Paper folding|Dice|Embedded figures|Pattern recognition|Figure matrices')
  ]
};

export function moduleOf(subject, topic) {
  return (SYLLABUS[subject] || []).find(x => x.topics.includes(topic))?.name ?? null;
}
