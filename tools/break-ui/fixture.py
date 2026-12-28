"""Worst-case content for the break-ui check.

    python3 tools/break-ui/fixture.py <copy of the repo>

Rewrites the content files of a COPY with long, short, missing and Thai values
that a real project could have. Components are never touched. Never run it on
the repo itself.
"""
import re, sys, pathlib
root = pathlib.Path(sys.argv[1]).resolve()
if (root / '.git').exists(): sys.exit('That is the repo, not a copy. Nothing changed.')
cases = root / 'src/content/case-studies'

def field(s, k, v):  # v None removes an optional field
    return re.sub(rf'^{k}: .*\n', '' if v is None else f'{k}: "{v}"\n', s, count=1, flags=re.M)

W = {
 'isuzu-motorsport-telemetry': dict(title='Predictive Maintenance and Remote Condition Monitoring for Distributed Wastewater Pumping Stations, Phase 2', clientPartner='Electricity Generating Authority of Thailand (EGAT), Transmission System Maintenance Division', result='Operators at the regional control centre see vibration, temperature and power data from all 1,284 pumps, with alarms sorted by how soon someone has to drive out.'),
 'lg-smart-laundry-iot': dict(title='Benachrichtigungseinstellungen für Energieversorgungsunternehmen', clientPartner='Donaudampfschifffahrtsgesellschaft', result='Störungsmeldungen in Echtzeit.'),
 'toyota-racing-telemetry': dict(title='ระบบตรวจสอบเครื่องจักรระยะไกลสำหรับโรงงานอุตสาหกรรมอาหารและเครื่องดื่ม', clientPartner='การไฟฟ้าฝ่ายผลิตแห่งประเทศไทย', result='ผู้จัดการโรงงานเห็นสถานะเครื่องจักรทุกเครื่องแบบเรียลไทม์และแก้ปัญหาได้ก่อนที่สายการผลิตจะหยุด'),
 'pt-racing-emission-telemetry': dict(title='Buoy', clientPartner=None, result='It floats.'),
 'lng-solar-farm-monitoring': dict(clientPartner='J'),
}
for slug, f in W.items():
    p = cases / f'{slug}.mdx'; s = p.read_text()
    for k, v in f.items(): s = field(s, k, v)
    if slug == 'isuzu-motorsport-telemetry':
        s = s.replace('value: "Sub-100ms"', 'value: "12,345,678.90 readings a day"').replace('value: "25Hz"', 'value: "-40 °C to +85 °C"').replace('label: "CAN / GPS acquisition"', 'label: "Operating temperature, enclosure and connectors included"')
        s = s.replace('layerName: "Firmware & Real-Time OS"', 'layerName: "Firmware, Real-Time OS & Over-the-Air Update Agent"')
        s += '\n## A heading an engineer could write: meta-openembedded/recipes-connectivity/mosquitto\n\nSee https://example.com/workspaces/elg/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved for the log.\n'
    if slug == 'pt-racing-emission-telemetry':
        s = re.sub(r'^architectureLayers:\n(  .*\n)+', '', s, flags=re.M)
        s = re.sub(r'^(deliverables:\n  - .*\n)(  - .*\n)+', r'\1', s, flags=re.M)
    p.write_text(s)

p = root / 'src/data/photos.ts'; s = p.read_text()
s = s.replace("'Live telemetry on a trackside screen beside the pit lane'", "'The regional control centre at Nonthaburi during the April 2026 commissioning week, with the shift supervisor comparing three pumping stations side by side'")
s = s.replace("'Drivers watching live data between sessions'", "'IMG_20250914_183022_HDR_portrait_edited_edited.HEIC'"); p.write_text(s)

p = root / 'src/data/faq.ts'; s = p.read_text()
s = s.replace("q: 'Can we start small?'", "q: 'Can we start with one site, keep our existing SCADA and PLC suppliers, and decide on the full rollout after the first maintenance season?'"); p.write_text(s)

p = root / 'src/content/insights/how-live-race-telemetry-works.mdx'; s = p.read_text()
s = field(s, 'title', 'NBTC-Zertifizierungsanforderungen for IoT devices: a practical guide')
s += '''
## Board comparison: RK3588 / Jetson-Orin-Nano / Hailo-8

| Board | CPU | NPU throughput | Memory bandwidth | Operating temperature | Long-term availability |
| --- | --- | --- | --- | --- | --- |
| Rockchip RK3588 industrial | 4x Cortex-A76, 4x Cortex-A55 | 6 TOPS | LPDDR5 | -40 °C to +85 °C | 2036 |

Build it with `bitbake core-image-minimal-xfce-with-telemetry-agent-and-ota-client -c populate_sdk`.

```bash
MACHINE=elg-gateway-imx8mp DISTRO=elg-industrial bitbake elg-telemetry-image --runall=fetch --continue
```

https://docs.example.com/embedded/yocto/meta-openembedded/recipes-connectivity/mosquitto/mosquitto_2.0.18.bb
'''
p.write_text(s)
print('worst case written to', root)
