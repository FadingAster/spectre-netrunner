Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class XI { [StructLayout(LayoutKind.Sequential)] public struct S { public uint n; public ushort b; public byte lt, rt; public short lx, ly, rx, ry; }
[DllImport("xinput1_4.dll")] public static extern uint XInputGetState(uint i, out S s); }
'@
$nomes=[ordered]@{A=0x1000;B=0x2000;X=0x4000;Y=0x8000;LB=0x100;RB=0x200;VIEW=0x20;MENU=0x10;L3=0x40;R3=0x80;CIMA=1;BAIXO=2;ESQ=4;DIR=8}
$segAnt=-1; $hist=New-Object Collections.ArrayList; $fim=(Get-Date).AddMinutes(25); $on=$false; $quedas=0; $ini=$null; $ap=@{}; $ant=0; $min=@(0,0,0,0);$max=@(0,0,0,0);$lt=0;$rt=0; $rep=New-Object Collections.ArrayList; $ultLb=$null;$curtos=0
while((Get-Date) -lt $fim){
 $ok=$false; $s=New-Object XI+S
 foreach($i in 0..3){ if([XI]::XInputGetState($i,[ref]$s) -eq 0){$ok=$true;break} }
 $t=Get-Date
 if($ok -and -not $on){ "$($t.ToString('HH:mm:ss')) ligou"; if(-not $ini){$ini=$t}; $on=$true }
 if(-not $ok -and $on){ "$($t.ToString('HH:mm:ss')) DESLIGOU"; $quedas++; $on=$false }
 if($ok){ $e=@($s.lx,$s.ly,$s.rx,$s.ry); foreach($k in 0..3){ if($e[$k] -lt $min[$k]){$min[$k]=$e[$k]}; if($e[$k] -gt $max[$k]){$max[$k]=$e[$k]} }
  if(($t-$ini).TotalSeconds -lt 8){[void]$rep.Add($e)}; $seg=[int][math]::Floor(($t-$ini).TotalSeconds); if($seg -ne $segAnt){ $segAnt=$seg; [void]$hist.Add(("{0,3}s  ESQ {1,7} {2,7}  DIR {3,7} {4,7}  LT {5,3} RT {6,3}" -f $seg,$s.lx,$s.ly,$s.rx,$s.ry,$s.lt,$s.rt)) }
  if($s.lt -gt $lt){$lt=$s.lt}; if($s.rt -gt $rt){$rt=$s.rt}
  foreach($n in $nomes.Keys){ $m=$nomes[$n]; if(($s.b -band $m) -and -not ($ant -band $m)){ $ap[$n]=1+[int]$ap[$n]; if($n -eq 'LB'){$ultLb=$t} } if($n -eq 'LB' -and ($ant -band $m) -and -not ($s.b -band $m) -and $ultLb -and ($t-$ultLb).TotalMilliseconds -lt 40){$curtos++} }
  $ant=$s.b }
 if($ini -and ($t-$ini).TotalSeconds -gt 180){break}
 Start-Sleep -Milliseconds $(if($on){5}else{300})
}
if(-not $ini){"nao apareceu em 25 minutos"; exit}
"quedas: $quedas"; "botoes (vezes): " + (($nomes.Keys | % { "$_=$([int]$ap[$_])" }) -join ' '); "LB com toque muito curto (<40 ms): $curtos"
"gatilhos, maximo de 255: LT=$lt RT=$rt"
foreach($k in 0..3){ $v=$rep | % { $_[$k] }; $m=$v | Measure-Object -Average -Minimum -Maximum; "{0}: alcance {1} a {2} | parado nos primeiros 8 s: media {3:N0}, de {4} a {5} (de 32767)" -f @('ESQ horizontal','ESQ vertical','DIR horizontal','DIR vertical')[$k],$min[$k],$max[$k],$m.Average,$m.Minimum,$m.Maximum }
"historico, 1 leitura por segundo:"; $hist
