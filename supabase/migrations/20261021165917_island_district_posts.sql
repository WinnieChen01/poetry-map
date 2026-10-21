-- Allow posts directly on island districts. Existing campus bounds and ownership checks remain in place.
alter table public.posts drop constraint posts_memory_pin_bounds;
alter table public.posts add constraint posts_memory_pin_bounds check (
 (map_id is null and pin_x is null and pin_y is null) or
 (map_id is not null and pin_x is not null and pin_y is not null and ((map_id = 'columbia' and pin_x between 0 and 1102 and pin_y between 0 and 1427) or (map_id = 'manhattan' and pin_x between 0 and 448 and pin_y between 0 and 960 and location is not null and location = any(array['Inwood','Hudson','Fort G.','Wash. Heights','Hamilton Hts','M''ville','Harlem','East Harlem','UWS','Central Pk','UES','Hell''s K','Times Sq','Midtown E','Chelsea','Garment','Murray Hill','Greenwich','Union Sq','Gramercy','SoHo','NoHo','East Vlg','Tribeca','Chinatown','Lower E','Battery Pk','Financial','Battery']::text[]))))
);
create or replace function public.publish_memory(draft_id uuid, selected_map text, selected_x double precision, selected_y double precision, selected_location text)
returns uuid language plpgsql security invoker set search_path = '' as $function$
declare draft public.generations%rowtype; saved_id uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if selected_map is null or selected_x is null or selected_y is null
 or selected_location is null or length(selected_location) > 100
 or not ((selected_map = 'columbia' and selected_x between 0 and 1102 and selected_y between 0 and 1427)
 or (selected_map = 'manhattan' and selected_x between 0 and 448 and selected_y between 0 and 960 and selected_location = any(array['Inwood','Hudson','Fort G.','Wash. Heights','Hamilton Hts','M''ville','Harlem','East Harlem','UWS','Central Pk','UES','Hell''s K','Times Sq','Midtown E','Chelsea','Garment','Murray Hill','Greenwich','Union Sq','Gramercy','SoHo','NoHo','East Vlg','Tribeca','Chinatown','Lower E','Battery Pk','Financial','Battery']::text[])))
 then raise exception 'Invalid map pin'; end if;
 select * into draft from public.generations where id = draft_id and user_id = auth.uid();
 if not found or draft.caption is null then raise exception 'Poem unavailable'; end if;
 select id into saved_id from public.posts where generation_id = draft_id;
 if saved_id is not null then return saved_id; end if;
 insert into public.posts (generation_id,user_id,image_id,caption,location,map_id,pin_x,pin_y)
 values (draft.id,auth.uid(),draft.image_id,draft.caption,coalesce(nullif(selected_location,''),'Campus grounds'),selected_map,selected_x,selected_y)
 on conflict (generation_id) do nothing returning id into saved_id;
 if saved_id is null then select id into saved_id from public.posts where generation_id = draft_id and user_id = auth.uid(); end if;
 return saved_id;
end;
$function$;

alter policy publish_own_generation on public.posts
with check (
 user_id = (select auth.uid()) and exists (
  select 1 from public.generations g
  where g.id = posts.generation_id and g.user_id = (select auth.uid())
    and g.caption = posts.caption and g.image_id = posts.image_id
    and (posts.map_id in ('columbia','manhattan') or not (g.location is distinct from posts.location))
 )
);

