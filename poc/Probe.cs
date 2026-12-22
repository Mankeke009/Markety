using System;
using System.Runtime.InteropServices;
using System.Diagnostics;
class Caja {
 [DllImport("winsqlite3.dll",CallingConvention=CallingConvention.Cdecl)]
 static extern int sqlite3_open(string file,out IntPtr db);
 [DllImport("winsqlite3.dll",CallingConvention=CallingConvention.Cdecl)]
 static extern int sqlite3_exec(IntPtr db,string sql,IntPtr callback,IntPtr arg,out IntPtr error);
 [DllImport("winsqlite3.dll",CallingConvention=CallingConvention.Cdecl)]
 static extern int sqlite3_close(IntPtr db);
 static void Main(){
  IntPtr db,err;
  if(sqlite3_open("poc/probe.db",out db)!=0) throw new Exception();
  if(sqlite3_exec(db,"BEGIN; CREATE TABLE IF NOT EXISTS scan(code TEXT PRIMARY KEY, price INTEGER CHECK(price>=0)); INSERT OR REPLACE INTO scan VALUES('00123',1290); COMMIT;",IntPtr.Zero,IntPtr.Zero,out err)!=0) throw new Exception();
  if(sqlite3_close(db)!=0) throw new Exception();
  Console.WriteLine("Bits {0}, memoria de trabajo {1} KiB",IntPtr.Size*8,Process.GetCurrentProcess().WorkingSet64/1024);
 }
}
