import java.io.*;
import java.security.*;
import java.security.cert.*;
import java.nio.*;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;
import static java.nio.ByteOrder.LITTLE_ENDIAN;

public class Verify {
 static ByteBuffer le(byte[] data){return ByteBuffer.wrap(data).order(LITTLE_ENDIAN);}
 static byte[] field(ByteBuffer b){int len=b.getInt();byte[] data=new byte[len];b.get(data);return data;}
 static void check(boolean ok){if(!ok)throw new IllegalArgumentException("verification failed");}
 static void same(byte[] a,byte[] b){check(Arrays.equals(a,b));}
 static byte[] digest(byte[] v)throws Exception{return MessageDigest.getInstance("SHA-256").digest(v);}
 public static void main(String[] args)throws Exception{
  byte[] data=Files.readAllBytes(Path.of(args[0]));
  ByteBuffer b=le(data);
  int end=data.length-22,cd=b.getInt(end+16);
  check(b.getInt(end)==0x06054b50&&b.getInt(cd)==0x02014b50);
  int block=cd-8-(int)b.getLong(cd-24);
  same(Arrays.copyOfRange(data,cd-16,cd),"APK Sig Block 42".getBytes());
  b.position(block);check(b.getLong()==cd-block-8&&b.getLong()==cd-block-40&&b.getInt()==0x7109871a);
  ByteBuffer signer=le(field(le(field(b))));
  byte[] signed=field(signer);
  ByteBuffer signatures=le(field(le(field(signer))));
  check(signatures.getInt()==0x103);
  byte[] sig=field(signatures),pub=field(signer);
  ByteBuffer content=le(signed),digests=le(field(le(field(content))));
  check(digests.getInt()==0x103);
  byte[] expected=field(digests);
  X509Certificate cert=(X509Certificate)CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(field(le(field(content)))));
  cert.verify(cert.getPublicKey());
  same(pub,cert.getPublicKey().getEncoded());
  Signature v=Signature.getInstance("SHA256withRSA");v.initVerify(cert);v.update(signed);check(v.verify(sig));
  byte[] footer=Arrays.copyOfRange(data,end,data.length);
  le(footer).putInt(16,block);
  ByteBuffer dig=ByteBuffer.allocate(101).order(LITTLE_ENDIAN).put((byte)90).putInt(3);
  for(byte[] part:List.of(Arrays.copyOfRange(data,0,block),Arrays.copyOfRange(data,cd,end),footer)){
   check(part.length<=1048576);
   byte[] prefix=ByteBuffer.allocate(5+part.length).order(LITTLE_ENDIAN).put((byte)165).putInt(part.length).put(part).array();
   dig.put(digest(prefix));
  }
  same(expected,digest(dig.array()));
  try(ZipFile z=new ZipFile(args[0])){
   byte[] html=z.getInputStream(z.getEntry("assets/index.html")).readAllBytes();same(html,Files.readAllBytes(Path.of(args[1])));
   byte[] dex=z.getInputStream(z.getEntry("classes.dex")).readAllBytes();
   same(Arrays.copyOfRange(dex,12,32),MessageDigest.getInstance("SHA-1").digest(Arrays.copyOfRange(dex,32,dex.length)));
   Adler32 ad=new Adler32();ad.update(dex,12,dex.length-12);check((int)ad.getValue()==le(dex).getInt(8));
   check(le(dex).getInt(32)==dex.length);
   for(int i=0;i<block;){
    check(b.getInt(i)==0x04034b50);
    int base=i+30+b.getShort(i+26)+b.getShort(i+28);check(base%4==0);i=base+b.getInt(i+18);
   }
  }
  System.out.println("APK v2 signature, payload hashes, local alignment and DEX checksums verified");
  System.out.println("Certificate SHA-256 "+HexFormat.of().formatHex(digest(cert.getEncoded())));
 }
}
