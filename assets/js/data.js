/* ============================================================
   你的所有學習歷程都寫在這裡。
   新增一筆之後，「學習歷程」、「檔案庫」和首頁的數量會自動更新。

   範例（複製到 ENTRIES 裡，改成自己的內容）：

   {
     year: '高二',                  // 高一、高二、高三
     type: 'contest',               // course 課程學習成果、multi 多元表現、self 自主學習、contest 競賽與證照
     title: '作品名稱',
     date: '2027-03-12',
     desc: '一兩句說明。',
     image: 'assets/img/檔名.jpg',  // 可省略
     imageAlt: '圖片內容',          // 有圖片才需要
     href: '連到哪一頁.html',       // 可省略
     pdf: { href: 'files/檔名.pdf', info: '10 頁，2.1 MB' },        // 可省略
     files: [{ name: 'main.py', href: 'files/code/main.py' }]       // 可省略
   },
   ============================================================ */
(function () {
  const YEARS = ['高一', '高二', '高三'];

  const TYPES = { course: '課程學習成果', multi: '多元表現', self: '自主學習', contest: '競賽與證照' };

  const ENTRIES = [
    {
      year: '高一', type: 'course', title: '讓物理動起來', date: '115-1',
      desc: 'Python 與微控制器。把物理課學到的東西寫成程式，從向量、拋體做到迷宮與彈弓遊戲。',
      href: 'physics.html', sim: 'orbit',
      pdf: { href: 'files/python-vpython-115-1.pdf', info: '14 頁，5.2 MB' },
      code: ['axes', 'rise', 'projectile', 'box', 'orbit', 'fourier', 'mazeA', 'mazeB', 'slingA', 'slingB']
    },
    {
      year: '高一', type: 'self', title: 'Velastra', date: '製作中',
      desc: '一款太空漂流遊戲，想把學到的物理機制放進去，讓遊戲多一層 Game Juice。',
      href: 'velastra.html', sim: 'drift'
    },
    {
      year: '高一', type: 'self', title: '4D 方塊', date: 'AI 輔助生成',
      desc: '因為好玩才做的。我覺得四維很有趣，所以看了維基百科，再依照我的理解下提示詞。',
      href: 'physics.html#w-tesseract', sim: 'tesseract', code: ['tesseract']
    },
    {
      year: '高一', type: 'self', title: '多邊形反彈', date: 'AI 輔助生成',
      desc: '球每撞到一次邊，多邊形就多一個邊，從三角形慢慢變得接近圓形。',
      href: 'physics.html#w-polygon', sim: 'polygon', code: ['polygon']
    }
  ];

  window.RECORD = { YEARS, TYPES, ENTRIES };
})();
