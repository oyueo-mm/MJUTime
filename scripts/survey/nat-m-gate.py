import importlib.util as i
s=i.spec_from_file_location('l','.preview/nat-lib.py');l=i.module_from_spec(s);s.loader.exec_module(l)
m=l.M('nat-gate',[(-420,-1.6),(-386.6,-1.52),(-359,-1.46),(-349.1,-.49),(-339.2,.55),(-319.2,1.95),(-299.4,2.88),(-270,4.4)],ref=-.49)
