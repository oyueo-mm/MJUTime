import importlib.util as i
s=i.spec_from_file_location('l','.preview/nat-lib.py');l=i.module_from_spec(s);s.loader.exec_module(l)
m=l.M('nat-road',[(-330,-1),(-299.3,.29),(-269.7,1.36),(-250,2.92),(-240,3.47),(-220.6,3.91),(-201.9,3.65)],ref=.29-3.37)
