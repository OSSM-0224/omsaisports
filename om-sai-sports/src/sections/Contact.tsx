"use client";

import {useState} from "react";
import type {FormEvent} from "react";
import {ArrowUpRight,MapPin,Phone,Mail} from "lucide-react";
export default function Contact(){
 const [form,setForm]=useState({name:"",phone:"",message:"",designId:""});
 const wa=process.env.NEXT_PUBLIC_WHATSAPP_NUMBER||"919920200218";
 const submit=(e:FormEvent)=>{e.preventDefault();const msg=`Hello OM SAI SPORTS, my name is ${form.name}. Phone: ${form.phone}. ${form.message} ${form.designId?`Design ID: ${form.designId}`:""}`;window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`,"_blank","noopener,noreferrer")};
 return <section id="contact" className="contact-section"><div className="contact-inner"><div><h2>Let’s make<br/><em>yours.</em></h2><p>Have a team in mind? Tell us what you’re imagining. We’ll take it from there.</p><div className="contact-details"><a href={`tel:${process.env.NEXT_PUBLIC_CONTACT_PHONE||"+919920200218"}`}><Phone/> {process.env.NEXT_PUBLIC_CONTACT_PHONE||"+91 99202 00218"}</a><a href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL||"omsaisports1975@gmail.com"}`}><Mail/> {process.env.NEXT_PUBLIC_CONTACT_EMAIL||"omsaisports1975@gmail.com"}</a><span><MapPin/> Navi Mumbai, Maharashtra, India</span></div></div>
 <form className="contact-form" onSubmit={submit}><label>Your name<input required autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Name"/></label><label>Phone number<input required type="tel" autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+91"/></label><label>What do you have in mind?<textarea required rows={3} value={form.message} onChange={e=>setForm({...form,message:e.target.value})} placeholder="Tell us about your team..."/></label><label>Design ID (optional)<input value={form.designId} onChange={e=>setForm({...form,designId:e.target.value})} placeholder="OSS-0123"/></label><button className="button button-orange" type="submit" data-cursor="SEND">Send on WhatsApp <ArrowUpRight size={17}/></button><small>Opens WhatsApp with your message ready to send.</small></form></div></section>
}
