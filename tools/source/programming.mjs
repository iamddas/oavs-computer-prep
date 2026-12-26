// Conceptual programming questions: [subtopic, question, options(correct first), explanation, difficulty]
export const concept = [
['C','Which operator gives the address of a variable in C?',['&','*','->','%'],'* dereferences a pointer.','E'],
['C','Which function allocates memory and initialises it to zero?',['calloc','malloc','realloc','free'],'malloc leaves memory uninitialised.','E'],
['C','The size of a union is at least the size of:',['Its largest member','The sum of all members','Its smallest member','A pointer'],'Members share storage (padding may add bytes).','M'],
['C','Which mode opens a file for appending text?',['"a"','"r"','"w"','"rb"'],'"w" truncates the file.','E'],
['C','A break statement inside a switch:',['Exits the switch','Restarts the switch','Exits the program','Skips to default'],'Without it execution falls through.','E'],
['C++','Which feature is resolved at run time?',['Virtual function call through a base pointer','Function overloading','Operator overloading','Template instantiation'],'Dynamic dispatch uses the object’s actual type.','M'],
['C++','A destructor’s name is preceded by:',['~','!','#','&'],'~ClassName().','E'],
['C++','Which access specifier makes members visible to the class and its derived classes, but not to unrelated code?',['protected','private','public','static'],'private excludes derived classes.','E'],
['C++','A class with at least one pure virtual function is:',['Abstract','Final','A template','Sealed'],'It cannot be instantiated.','M'],
['C++','Which keyword is used to raise an exception?',['throw','raise','catch','signal'],'try/catch handle it.','E'],
['C++','A copy constructor takes its argument by reference because passing by value would:',['Require calling the copy constructor again, recursively','Be slower by one cycle only','Change the class size','Make the object constant'],'Passing by value needs a copy.','H'],
['Java','Which component executes Java bytecode?',['JVM','javac','javadoc','Source editor'],'javac produces the bytecode.','E'],
['Java','Which includes the compiler and development tools?',['JDK','JRE','JVM','JIT only'],'JDK = runtime plus development tools.','E'],
['Java','A Java class can extend how many classes directly?',['One','Two','Any number','None'],'Multiple inheritance of classes is not allowed.','E'],
['Java','Which collection does not allow duplicate elements?',['Set','List','ArrayList','LinkedList'],'Set models a mathematical set.','E'],
['Java','Which method starts a new thread of execution?',['start()','run()','begin()','execute()'],'Calling run() directly executes on the current thread.','M'],
['Java','Garbage collection in Java reclaims:',['Objects that are no longer reachable','All static methods','Source files','Local primitive variables on the stack'],'Reachability decides eligibility.','E'],
['Java','Which statement about interfaces is correct?',['A class may implement multiple interfaces','An interface can be instantiated with new directly','Interfaces cannot declare constants','A class may implement only one interface'],'This gives multiple inheritance of type.','M'],
['Java','Which block runs whether or not an exception occurs (barring JVM exit)?',['finally','catch','throws','static'],'Used for cleanup.','E'],
['Python','Which data type is immutable?',['tuple','list','dict','set'],'Tuples cannot be modified.','E'],
['Python','Which keyword defines a function?',['def','function','fun','define'],'def name(): …','E'],
['Python','Which is the correct way to create an empty set?',['set()','{}','[]','()'],'{} creates an empty dict.','M'],
['Python','Which block handles an exception in Python?',['except','catch','handle','rescue'],'try/except.','E'],
['Python','The statement used to open a file so that it closes automatically is:',['with open(...) as f:','auto open(...)','using open(...)','open.close(...)'],'The context manager closes the file.','E']
];

// Output questions. Every one is EXECUTED by tools/build-bank.mjs; a wrong key is rejected.
// lang 'c' snippets use only int arithmetic whose meaning is identical in Java and are checked with that transcription.
export const output = [
{lang:'c',code:'int a = 5;\nint b = a++ + 10;\nprintf("%d %d", a, b);',java:'int a=5;int b=a++ + 10;System.out.print(a+" "+b);',options:['6 15','5 15','6 16','5 16'],exp:'a++ yields 5 in the expression, then a becomes 6.',d:'E'},
{lang:'c',code:'int i, s = 0;\nfor (i = 1; i <= 5; i++) {\n  if (i == 3) continue;\n  s += i;\n}\nprintf("%d", s);',java:'int i,s=0;for(i=1;i<=5;i++){if(i==3)continue;s+=i;}System.out.print(s);',options:['12','15','3','7'],exp:'1+2+4+5 = 12.',d:'E'},
{lang:'c',code:'int x = 7, y = 2;\nprintf("%d %d", x / y, x % y);',java:'int x=7,y=2;System.out.print((x/y)+" "+(x%y));',options:['3 1','3.5 1','4 1','3 2'],exp:'Integer division truncates.',d:'E'},
{lang:'c',code:'int x = 2;\nswitch (x) {\n  case 1: printf("A");\n  case 2: printf("B");\n  case 3: printf("C"); break;\n  default: printf("D");\n}',java:'int x=2;switch(x){case 1:System.out.print("A");case 2:System.out.print("B");case 3:System.out.print("C");break;default:System.out.print("D");}',options:['BC','B','BCD','ABC'],exp:'Execution falls through from case 2 to the break.',d:'M'},
{lang:'c',code:'int f(int n) { return n <= 1 ? 1 : n * f(n - 1); }\n/* in main */\nprintf("%d", f(5));',java:'System.out.print(f(5));',javaMembers:'static int f(int n){return n<=1?1:n*f(n-1);}',options:['120','24','15','5'],exp:'Factorial of 5.',d:'E'},
{lang:'c',code:'int a[] = {10, 20, 30, 40};\nint *p = a + 1;\nprintf("%d", *(p + 2));',java:'int[] a={10,20,30,40};int p=1;System.out.print(a[p+2]);',options:['40','30','20','22'],exp:'p points to a[1]; p+2 is a[3].',d:'M'},
{lang:'c',code:'int x = 6, y = 3;\nprintf("%d %d %d", x & y, x | y, x ^ y);',java:'int x=6,y=3;System.out.print((x&y)+" "+(x|y)+" "+(x^y));',options:['2 7 5','2 5 7','3 6 5','1 7 6'],exp:'6=110, 3=011.',d:'M'},
{lang:'python',code:'a = [1, 2, 3, 4, 5]\nprint(a[1:4])',options:['[2, 3, 4]','[1, 2, 3, 4]','[2, 3, 4, 5]','[1, 2, 3]'],exp:'Slicing excludes the stop index.',d:'E'},
{lang:'python',code:'x = [1, 2]\ny = x\ny.append(3)\nprint(x)',options:['[1, 2, 3]','[1, 2]','[3]','Error'],exp:'x and y refer to the same list.',d:'M'},
{lang:'python',code:'print(7 // 2, 7 % 2, 2 ** 3)',options:['3 1 8','3.5 1 8','3 1 6','4 1 8'],exp:'// is floor division and ** is power.',d:'E'},
{lang:'python',code:'def f(n, acc=[]):\n    acc.append(n)\n    return acc\nf(1)\nprint(f(2))',options:['[1, 2]','[2]','[1]','Error'],exp:'The default list is created once and shared between calls.',d:'H'},
{lang:'python',code:'d = {"a": 1, "b": 2}\nd["a"] = d.get("c", 5)\nprint(sum(d.values()))',options:['7','3','8','Error'],exp:'get returns the default 5; 5 + 2 = 7.',d:'M'},
{lang:'python',code:'print(len(set("banana")))',options:['3','6','4','2'],exp:'Unique characters: b, a, n.',d:'E'},
{lang:'python',code:'s = "Python"\nprint(s[::-1][:3])',options:['noh','Pyt','hon','nohtyP'],exp:'Reverse the string, then take three characters.',d:'M'},
{lang:'java',code:'String a = "OAVS";\nString b = new String("OAVS");\nSystem.out.print((a == b) + " " + a.equals(b));',java:'String a="OAVS";String b=new String("OAVS");System.out.print((a==b)+" "+a.equals(b));',options:['false true','true true','true false','false false'],exp:'== compares references; equals compares content.',d:'M'},
{lang:'java',code:'int x = 10;\nSystem.out.print(x++ + ++x);',java:'int x=10;System.out.print(x++ + ++x);',options:['22','21','20','23'],exp:'10 + 12 = 22 (Java evaluates left to right).',d:'H'},
{lang:'java',code:'System.out.print("A" + 2 + 3);\nSystem.out.print(" " + (2 + 3));',java:'System.out.print("A"+2+3);System.out.print(" "+(2+3));',options:['A23 5','A5 5','A23 23','5A 5'],exp:'String concatenation proceeds left to right.',d:'M'},
{lang:'java',code:'class P { String hi() { return "P"; } }\nclass Q extends P { String hi() { return "Q"; } }\n// in main\nP p = new Q();\nSystem.out.print(p.hi());',java:'P p=new Q();System.out.print(p.hi());',javaMembers:'static class P{String hi(){return "P";}} static class Q extends P{String hi(){return "Q";}}',options:['Q','P','PQ','Compilation error'],exp:'Instance methods are dispatched on the runtime type.',d:'M'}
];
