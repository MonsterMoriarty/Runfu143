using System;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Collections.Generic;
public class Studio {
 const int Port=48763;
 static string url="http://127.0.0.1:"+Port;
 static string path,dir,file;
 static Encoding utf=new UTF8Encoding(false,true);
 static object gate=new object();
 static void Reply(Stream s,int n,string type,byte[] payload,string rev){
  string code=n==200?"OK":n==409?"Conflict":"Error";
  byte[] b=utf.GetBytes("HTTP/1.1 "+n+" "+code+"\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nContent-Type: "+type+"; charset=utf-8\r\nX-Revision: "+rev+"\r\nContent-Length: "+payload.Length+"\r\n\r\n");
  s.Write(b,0,b.Length);s.Write(payload,0,payload.Length);
 }
 static void Request(object obj){
  using(var c=(TcpClient)obj)try{
   c.ReceiveTimeout=7000;c.SendTimeout=15000;var s=c.GetStream();
   StringBuilder sb=new StringBuilder();
   while(sb.Length<16384){
    int x=s.ReadByte();if(x<0)return;sb.Append((char)x);
    int l=sb.Length;if(l>=4&&sb[l-4]=='\r'&&sb[l-3]=='\n'&&sb[l-2]=='\r'&&sb[l-1]=='\n')break;
   }
   string[] lines=sb.ToString().Split(new[]{"\r\n"},StringSplitOptions.RemoveEmptyEntries);
   var headers=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
   foreach(var ln in lines){int i=ln.IndexOf(':');if(i>0)headers[ln.Substring(0,i)]=ln.Substring(i+1).Trim();}
   if(headers["Host"]!="127.0.0.1:"+Port)return;
   if(lines[0].StartsWith("GET / ")){Reply(s,200,"text/html",File.ReadAllBytes(path),"");return;}
   if(lines[0].StartsWith("GET /ping ")){Reply(s,200,"text/plain",utf.GetBytes("RUNFU143-v1"),"");return;}
   bool post=lines[0].StartsWith("POST /state ");
   if(!post&&!lines[0].StartsWith("GET /state ")){Reply(s,404,"text/plain",new byte[0],"");return;}
   byte[] data=null;
   if(post){
    if(headers["Origin"]!=url||headers["X-Project"]!="runfu143"||!headers["Content-Type"].StartsWith("application/json"))return;
    int len=int.Parse(headers["Content-Length"]);if(len<2||len>1048576)return;
    data=new byte[len];
    for(int i=0;i<len;){int n=s.Read(data,i,len-i);if(n<1)return;i+=n;}
    string j=utf.GetString(data);if(!j.StartsWith("{\"project\":\"runfu143\",")||!j.EndsWith("}"))return;
   }
   lock(gate){
    string rev=File.Exists(file)?File.GetLastWriteTimeUtc(file).Ticks.ToString():"0";
    if(post){
     if(headers["X-Revision"]!=rev){Reply(s,409,"text/plain",new byte[0],rev);return;}
     string tmp=Path.Combine(dir,Guid.NewGuid().ToString()+".tmp");
     using(var f=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){f.Write(data,0,data.Length);f.Flush(true);}
     if(File.Exists(file))File.Replace(tmp,file,Path.Combine(dir,"history",DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fffffff")+"-"+rev+".json"));else File.Move(tmp,file);
     rev=File.GetLastWriteTimeUtc(file).Ticks.ToString();
    }
    Reply(s,200,"application/json",File.Exists(file)?File.ReadAllBytes(file):utf.GetBytes("{}"),rev);
   }
  }catch(Exception e){Console.WriteLine(e.Message);}
 }
 public static void Run(string html,bool open){
  path=html;dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Runfu143","edits-v1");
  Directory.CreateDirectory(Path.Combine(dir,"history"));file=Path.Combine(dir,"current.json");
  TcpListener l=new TcpListener(IPAddress.Loopback,Port);
  try{l.Start();}catch(SocketException){
   using(var w=new WebClient()){w.Proxy=null;if(w.DownloadString(url+"/ping")!="RUNFU143-v1")throw;}
   if(open)Process.Start(url);return;
  }
  Console.WriteLine(url);Console.WriteLine(dir);
  if(open)Process.Start(url);
  while(true)ThreadPool.QueueUserWorkItem(Request,l.AcceptTcpClient());
 }
}
